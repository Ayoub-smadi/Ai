import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, ChevronRight, Minus, Plus, Search, ShoppingBag, Sprout, Trash2, X } from 'lucide-react';
import { Link } from 'wouter';
import type { QuoteCatalogCategory, QuoteCatalogItem } from '@/data/quote-catalog';
import { getUserAddedManagedPlants } from '@/data/managed-plants';
import { resolveQuoteRequestImage, submitQuoteRequest, type QuoteRequestItem } from '@/data/quote-requests';
import { normalizeContactPhone, type ContactPhoneCountry } from '@/lib/phone-validation';
import QuoteDeliveryLogo from '@/components/quote-delivery-logo';
import './public-quote-request-page.css';

type CartItem = QuoteRequestItem & { productId: string };
type PhoneCountry = ContactPhoneCountry | '';
type SelectionSize = '' | 'small' | 'medium' | 'large' | 'height';

const phoneCountries: Array<{ code: ContactPhoneCountry; label: string; dialCode: string }> = [
  { code: 'JO', label: 'الأردن', dialCode: '+962' },
  { code: 'QA', label: 'قطر', dialCode: '+974' },
  { code: 'SA', label: 'السعودية', dialCode: '+966' },
];
const sizeOptions: Array<{ value: Exclude<SelectionSize, '' | 'height'>; label: string }> = [
  { value: 'small', label: 'صغير' },
  { value: 'medium', label: 'وسط' },
  { value: 'large', label: 'كبير' },
];

function catalogWithManagedPlants(): QuoteCatalogCategory[] {
  const grouped = new Map<string, QuoteCatalogItem[]>();
  for (const plant of getUserAddedManagedPlants()) {
    const categoryId = plant.categoryId?.trim() || 'user-added-plants';
    const group = grouped.get(categoryId) || [];
    group.push(plant);
    grouped.set(categoryId, group);
  }

  return [...grouped.entries()].map(([id, items]) => ({
    id,
    nameAr: items[0]?.categoryAr?.trim() || 'نباتات مضافة',
    nameEn: items[0]?.categoryEn?.trim() || '',
    icon: 'leaf',
    accent: '#557b67',
    items,
  }));
}

export default function PublicQuoteRequestPage() {
  const categories = useMemo(catalogWithManagedPlants, []);
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id || '');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<QuoteCatalogItem | null>(null);
  const [selectedSize, setSelectedSize] = useState<SelectionSize>('');
  const [customHeightCm, setCustomHeightCm] = useState('');
  const [selectionError, setSelectionError] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>('');
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup' | ''>('');
  const [region, setRegion] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    const requestedPlantId = new URLSearchParams(window.location.search).get('plantId');
    if (!requestedPlantId) return;
    const plant = categories.flatMap((category) => category.items).find((item) => item.id === requestedPlantId);
    if (plant) setSelectedProduct(plant);
  }, [categories]);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleCategories = categories.map((category) => ({
    ...category,
    items: category.items.filter((item) => !normalizedSearch || `${item.nameAr} ${item.nameEn} ${item.categoryAr}`.toLocaleLowerCase().includes(normalizedSearch)),
  })).filter((category) => category.items.length > 0);
  const currentCategory = visibleCategories.find((category) => category.id === activeCategory) || visibleCategories[0];
  const normalizedPhone = phoneCountry ? normalizeContactPhone(phoneCountry, phone) : null;
  const phoneError = phoneTouched && phone.trim() && !normalizedPhone
    ? 'أدخل رقمًا صحيحًا للدولة المحددة.'
    : '';

  const openProduct = (product: QuoteCatalogItem) => {
    setSelectedProduct(product);
    setSelectedSize('');
    setCustomHeightCm('');
    setSelectedQuantity(1);
    setSelectionError('');
  };

  const addProduct = () => {
    if (!selectedProduct) return;
    const height = Number(customHeightCm);
    if (!selectedSize || (selectedSize === 'height' && (!Number.isInteger(height) || height < 1))) {
      setSelectionError(selectedSize === 'height' ? 'أدخل الارتفاع بالسنتيمتر كعدد صحيح.' : 'اختر الحجم أو أدخل ارتفاعًا مخصصًا.');
      return;
    }
    const size = selectedSize === 'height'
      ? `ارتفاع ${height} سم`
      : sizeOptions.find((option) => option.value === selectedSize)?.label || '';
    const productId = `${selectedProduct.id}::${size}`;
    const newItem: CartItem = {
      productId,
      id: selectedProduct.id,
      name: selectedProduct.nameAr,
      category: selectedProduct.categoryAr,
      image: resolveQuoteRequestImage(selectedProduct.image),
      size,
      quantity: selectedQuantity,
    };
    setCart((items) => {
      const existing = items.find((item) => item.productId === productId);
      return existing
        ? items.map((item) => item.productId === productId ? { ...item, quantity: item.quantity + selectedQuantity } : item)
        : [...items, newItem];
    });
    setSelectedProduct(null);
    setSelectedQuantity(1);
    setSelectionError('');
  };

  const setQuantity = (productId: string, quantity: number) => {
    const safeQuantity = Number.isFinite(quantity) ? Math.min(100000, Math.max(1, Math.floor(quantity))) : 1;
    setCart((items) => items.map((item) => item.productId === productId ? { ...item, quantity: safeQuantity } : item));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPhoneTouched(true);
    if (!cart.length || !fulfillment || !phoneCountry || !normalizedPhone || !customerName.trim() || (fulfillment === 'delivery' && !region.trim())) return;
    const request = submitQuoteRequest({
      customerName: customerName.trim(),
      phone: normalizedPhone,
      phoneCountry,
      fulfillment,
      region: fulfillment === 'delivery' ? region.trim() : '',
      items: cart.map(({ productId: _productId, ...item }) => item),
    });
    setSubmittedId(request.id);
    setCart([]);
  };

  const totalUnits = cart.reduce((total, item) => total + item.quantity, 0);

  return <main className="plant-quote-page" dir="rtl">
    <header className="plant-quote-header">
      <Link className="plant-quote-back-link" href="/plants"><ArrowLeft size={16} /> دليل النباتات</Link>
      <div className="plant-quote-brand"><QuoteDeliveryLogo /></div>
      <span className="plant-quote-step-label">طلب تسعير النباتات</span>
    </header>

    {submittedId ? <section className="plant-quote-success">
      <div className="plant-quote-success-icon"><Check size={27} /></div>
      <span className="plant-quote-eyebrow">تم استلام الطلب</span>
      <h1>شكرًا لك، وصلنا طلب التسعير</h1>
      <p>سيتم التواصل معك على رقم الهاتف الذي أدخلته لمتابعة تفاصيل الطلب.</p>
      <div className="plant-quote-reference">رقم الطلب <strong dir="ltr">{submittedId.slice(0, 8).toUpperCase()}</strong></div>
      <Link className="plant-quote-primary-button" href="/plants">العودة إلى دليل النباتات</Link>
    </section> : <>
      <section className="plant-quote-hero">
        <span className="plant-quote-eyebrow">QADRI NURSERY · PLANT REQUEST</span>
        <h1>اختر نباتاتك، وسنجهّز لك عرض السعر</h1>
        <p>اختر النباتات المتاحة، حدّد الكمية والحجم أو الارتفاع، ثم أرسل بيانات التواصل والاستلام.</p>
        <div className="plant-quote-steps"><span className={!checkoutOpen ? 'active' : ''}>١ <b>اختيار النباتات</b></span><i /><span className={checkoutOpen ? 'active' : ''}>٢ <b>بيانات الطلب</b></span></div>
      </section>

      {!checkoutOpen ? <section className="plant-quote-catalog-wrap">
        <div className="plant-quote-catalog-heading">
          <div><span className="plant-quote-eyebrow">النباتات المتاحة</span><h2>اختر من دليل النباتات</h2></div>
          <label className="plant-quote-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن نبتة بالاسم…" /><span>{visibleCategories.reduce((sum, category) => sum + category.items.length, 0)}</span></label>
        </div>

        {categories.length ? <div className="plant-quote-browser">
          <aside className="plant-quote-category-list" aria-label="أقسام النباتات">
            {visibleCategories.map((category) => <button type="button" key={category.id} className={category.id === (currentCategory?.id || activeCategory) ? 'active' : ''} onClick={() => setActiveCategory(category.id)}>
              <span className="plant-quote-category-icon"><Sprout size={17} /></span><span><strong>{category.nameAr}</strong><small>{category.items.length} نبتة</small></span><ChevronRight size={15} />
            </button>)}
          </aside>
          <div className="plant-quote-products">
            {currentCategory ? <><div className="plant-quote-category-title"><div><span className="plant-quote-eyebrow">{currentCategory.nameEn}</span><h3>{currentCategory.nameAr}</h3></div><span>{currentCategory.items.length} نبتة</span></div>
              <div className="plant-quote-product-grid">{currentCategory.items.map((item) => <button type="button" className="plant-quote-product" key={item.id} onClick={() => openProduct(item)}>
                <span className="plant-quote-product-image">{item.image ? <img src={resolveQuoteRequestImage(item.image) || item.image} alt={item.nameAr} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <Sprout size={39} />}</span>
                <span className="plant-quote-product-copy"><strong>{item.nameAr}</strong>{item.nameEn && <em dir="ltr">{item.nameEn}</em>}</span>
                <span className="plant-quote-product-choose"><Plus size={14} /> اختر الكمية والحجم</span>
              </button>)}</div>
            </> : <p className="plant-quote-empty">لا توجد نتائج مطابقة لبحثك.</p>}
          </div>
        </div> : <div className="plant-quote-empty-state"><Sprout size={30} /><h2>لا توجد نباتات متاحة حاليًا</h2><p>ستظهر هنا النباتات التي أُضيفت إلى دليل النباتات.</p><Link className="plant-quote-secondary-button" href="/plants">العودة إلى دليل النباتات</Link></div>}

        {cart.length > 0 && <div className="plant-quote-cart-bar"><span><ShoppingBag size={18} /> اخترت <strong>{cart.length}</strong> أنواع · الكمية الإجمالية <strong>{totalUnits}</strong></span><button type="button" className="plant-quote-primary-button" onClick={() => setCheckoutOpen(true)}>متابعة الطلب <ArrowLeft size={16} /></button></div>}
      </section> : <section className="plant-quote-checkout">
        <button type="button" className="plant-quote-secondary-button plant-quote-return" onClick={() => setCheckoutOpen(false)}><ArrowLeft size={15} /> العودة لاختيار النباتات</button>
        <div className="plant-quote-checkout-grid">
          <section className="plant-quote-panel plant-quote-order-panel">
            <div className="plant-quote-panel-heading"><div><span className="plant-quote-eyebrow">مراجعة الاختيار</span><h2>النباتات والكميات</h2></div><span className="plant-quote-count">{totalUnits}</span></div>
            {cart.length ? <div className="plant-quote-cart-list">{cart.map((item) => <article className="plant-quote-cart-item" key={item.productId}>
              <div className="plant-quote-cart-plant"><strong>{item.name}</strong><span>{item.size}</span></div>
              <label>الكمية<input type="number" min="1" step="1" value={item.quantity} onChange={(event) => setQuantity(item.productId, Number(event.target.value))} /></label>
              <button type="button" className="plant-quote-remove" aria-label={`حذف ${item.name}`} onClick={() => setCart((items) => items.filter((entry) => entry.productId !== item.productId))}><Trash2 size={16} /></button>
            </article>)}</div> : <div className="plant-quote-empty">أضف نبتة واحدة على الأقل قبل متابعة الطلب.</div>}
          </section>

          <form className="plant-quote-panel plant-quote-form" onSubmit={submit}>
            <div className="plant-quote-panel-heading"><div><span className="plant-quote-eyebrow">بيانات التواصل</span><h2>أين نرسل عرض السعر؟</h2></div></div>
            <label className="plant-quote-field">الاسم الكامل <span>*</span><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required maxLength={120} autoComplete="name" placeholder="اكتب اسمك" /></label>
            <div className="plant-quote-phone-row">
              <label className="plant-quote-field">الدولة <span>*</span><select value={phoneCountry} onChange={(event) => { setPhoneCountry(event.target.value as PhoneCountry); setPhoneTouched(false); }} required>
                <option value="" disabled>اختر الدولة</option>{phoneCountries.map((country) => <option key={country.code} value={country.code}>{country.label} {country.dialCode}</option>)}
              </select></label>
              <label className="plant-quote-field">رقم الهاتف <span>*</span><input type="tel" inputMode="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} onBlur={() => setPhoneTouched(true)} required maxLength={32} autoComplete="tel" aria-invalid={Boolean(phoneError)} placeholder="الرقم المحلي أو الدولي" /></label>
            </div>
            {phoneError && <p className="plant-quote-validation-error" role="alert">{phoneError}</p>}
            <p className="plant-quote-hint">ندعم أرقام الأردن وقطر والسعودية.</p>

            <fieldset className="plant-quote-fulfillment"><legend>طريقة الاستلام <span>*</span></legend>
              <label className={fulfillment === 'delivery' ? 'active' : ''}><input type="radio" name="fulfillment" required value="delivery" checked={fulfillment === 'delivery'} onChange={() => setFulfillment('delivery')} />توصيل إلى المنطقة</label>
              <label className={fulfillment === 'pickup' ? 'active' : ''}><input type="radio" name="fulfillment" required value="pickup" checked={fulfillment === 'pickup'} onChange={() => setFulfillment('pickup')} />استلام من الأردن</label>
            </fieldset>
            {fulfillment === 'delivery' && <label className="plant-quote-field">منطقة التوصيل <span>*</span><input value={region} onChange={(event) => setRegion(event.target.value)} required maxLength={160} autoComplete="street-address" placeholder="الدولة، المدينة، والمنطقة أو الحي" /></label>}
            <button type="submit" className="plant-quote-primary-button plant-quote-submit" disabled={!cart.length || !customerName.trim() || !normalizedPhone || !fulfillment || (fulfillment === 'delivery' && !region.trim())}>إرسال طلب عرض السعر <ArrowLeft size={16} /></button>
            <p className="plant-quote-required-note">الحقول المطلوبة مميّزة بعلامة *</p>
          </form>
        </div>
      </section>}
    </>}

    {selectedProduct && <div className="plant-quote-modal-backdrop" onClick={() => setSelectedProduct(null)}>
      <section className="plant-quote-modal" role="dialog" aria-modal="true" aria-labelledby="plant-quote-modal-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="plant-quote-modal-close" onClick={() => setSelectedProduct(null)} aria-label="إغلاق"><X size={18} /></button>
        <div className="plant-quote-modal-heading"><span className="plant-quote-eyebrow">إضافة إلى طلبك</span><h2 id="plant-quote-modal-title">{selectedProduct.nameAr}</h2>{selectedProduct.nameEn && <p dir="ltr">{selectedProduct.nameEn}</p>}</div>
        {selectedProduct.descriptionAr && <p className="plant-quote-modal-description">{selectedProduct.descriptionAr}</p>}
        <div className="plant-quote-modal-options">
          <label className="plant-quote-field">الحجم <span>*</span><select value={selectedSize} onChange={(event) => { setSelectedSize(event.target.value as SelectionSize); setSelectionError(''); }}>
            <option value="">اختر الحجم</option>{sizeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}<option value="height">أدخل الارتفاع بالسنتيمتر</option>
          </select></label>
          {selectedSize === 'height' && <label className="plant-quote-field">الارتفاع (سم) <span>*</span><input type="number" min="1" step="1" inputMode="numeric" value={customHeightCm} onChange={(event) => { setCustomHeightCm(event.target.value); setSelectionError(''); }} placeholder="مثال: 180" required /></label>}
          <label className="plant-quote-field">الكمية <span>*</span><div className="plant-quote-quantity"><button type="button" onClick={() => setSelectedQuantity((value) => Math.max(1, value - 1))} aria-label="تقليل الكمية"><Minus size={15} /></button><input type="number" min="1" step="1" value={selectedQuantity} onChange={(event) => setSelectedQuantity(Math.min(100000, Math.max(1, Math.floor(Number(event.target.value) || 1))))} /><button type="button" onClick={() => setSelectedQuantity((value) => Math.min(100000, value + 1))} aria-label="زيادة الكمية"><Plus size={15} /></button></div></label>
        </div>
        {selectionError && <p className="plant-quote-validation-error" role="alert">{selectionError}</p>}
        <div className="plant-quote-modal-actions"><button type="button" className="plant-quote-primary-button" onClick={addProduct}><Plus size={16} /> إضافة للنباتات المختارة</button><button type="button" className="plant-quote-secondary-button" onClick={() => setSelectedProduct(null)}>متابعة التصفح</button></div>
      </section>
    </div>}
  </main>;
}
