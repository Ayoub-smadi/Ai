import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, Download, Leaf, QrCode, Search, Sprout, X } from 'lucide-react';
import { Link, useRoute } from 'wouter';
import { QRCodeSVG } from 'qrcode.react';
import { getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY, type ManagedPlant } from '@/data/managed-plants';
import { resolveQuoteRequestImage } from '@/data/quote-requests';
import './plant-guide-page.css';

const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const pageUrl = (path: string) => new URL(`${basePath}${path.startsWith('/') ? path : `/${path}`}`, window.location.origin).toString();
const plantUrl = (id: string) => pageUrl(`/plants/${encodeURIComponent(id)}`);
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').toLocaleLowerCase();
type GuideLanguage = 'ar' | 'en';
const categoryLabel = (value: string, lang: GuideLanguage) => lang === 'en' && ['أشجار مثمرة', 'اشجار مثمرة'].includes(value.trim()) ? 'Fruit trees' : value;
const safeFilename = (value: string) => value.normalize('NFKC').replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-|-$/g, '') || 'plant';

type GuidePlant = Pick<ManagedPlant,
  'id' | 'nameAr' | 'nameEn' | 'scientificName' | 'categoryAr' | 'descriptionAr' | 'descriptionEn' | 'image' |
  'plantingSeasonAr' | 'plantingSeasonEn' | 'preferredClimateAr' | 'preferredClimateEn' | 'soilTypeAr' | 'soilTypeEn'> & {
    imageUrl: string;
  };

function mapManagedPlant(plant: ManagedPlant): GuidePlant {
  return {
    id: plant.id,
    nameAr: plant.nameAr,
    nameEn: plant.nameEn,
    scientificName: plant.scientificName,
    categoryAr: plant.categoryAr,
    descriptionAr: plant.descriptionAr,
    descriptionEn: plant.descriptionEn,
    image: plant.image,
    imageUrl: plant.image ? resolveQuoteRequestImage(plant.image) || plant.image : '',
    plantingSeasonAr: plant.plantingSeasonAr,
    plantingSeasonEn: plant.plantingSeasonEn,
    preferredClimateAr: plant.preferredClimateAr,
    preferredClimateEn: plant.preferredClimateEn,
    soilTypeAr: plant.soilTypeAr,
    soilTypeEn: plant.soilTypeEn,
  };
}

function useCurrentPlants() {
  const [plants, setPlants] = useState<GuidePlant[]>(() => getUserAddedManagedPlants().map(mapManagedPlant));
  useEffect(() => {
    const refresh = () => setPlants(getUserAddedManagedPlants().map(mapManagedPlant));
    const onStorage = (event: StorageEvent) => { if (!event.key || event.key === MANAGED_PLANTS_STORAGE_KEY) refresh(); };
    window.addEventListener('qadri-managed-plants-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('qadri-managed-plants-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return plants;
}

function PlantImage({ plant, className = '', lang = 'ar' }: { plant: GuidePlant; className?: string; lang?: GuideLanguage }) {
  const [failed, setFailed] = useState(false);
  const alt = lang === 'en' && plant.nameEn ? plant.nameEn : plant.nameAr;
  return <div className={`plant-guide-image ${className}`}>
    {plant.imageUrl && !failed
      ? <img src={plant.imageUrl} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      : <div className="plant-guide-image-fallback" aria-hidden="true"><Leaf size={42} strokeWidth={1.25} /></div>}
    {plant.categoryAr && <span className="plant-guide-image-category">{categoryLabel(plant.categoryAr, lang)}</span>}
  </div>;
}

const navbarColor = '#020618';
function accentFor() { return navbarColor; }

export function PlantGuideHomeFeature({ lang }: { lang: 'ar' | 'en' }) {
  const isArabic = lang === 'ar';
  return <section className="plant-guide-home-section" aria-labelledby="plant-guide-home-title" dir={isArabic ? 'rtl' : 'ltr'}>
    <div className="plant-guide-home-shell">
      <div className="plant-guide-home-copy">
        <span className="plant-guide-kicker"><Sprout size={14} /> {isArabic ? 'دليل النباتات' : 'Plant guide'}</span>
        <h2 id="plant-guide-home-title">{isArabic ? 'بيانات نبتتك.' : 'Your plant, your details.'}<br /><span>{isArabic ? 'كما أُدخلت تمامًا.' : 'Exactly as entered.'}</span></h2>
        <p>{isArabic ? 'يعرض سجل كل نبتة الأسماء والوصف ومعلومات العناية التي أضافها صاحب المشتل فقط. الحقول الفارغة لا تُملأ بتخمينات.' : 'Each plant record shows only names, descriptions, and care details entered by the nursery owner. Blank fields stay blank.'}</p>
        <div className="plant-guide-region-chips" aria-label={isArabic ? 'معلومات الدليل' : 'Guide information'}>
          <span><BookOpen size={12} />{isArabic ? 'سجل ثنائي اللغة' : 'Bilingual plant records'}</span>
        </div>
        <Link className="plant-guide-home-button" href="/plants">{isArabic ? 'تصفّح النباتات' : 'Browse plants'} {isArabic ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</Link>
        <small>{isArabic ? 'الاسم الإنجليزي والوصف ومعلومات العناية اختيارية.' : 'English names, descriptions, and care details are optional.'}</small>
      </div>
      <div className="plant-guide-home-qr-stage">
        <div className="plant-guide-home-orbit plant-guide-home-orbit-one" />
        <div className="plant-guide-home-orbit plant-guide-home-orbit-two" />
        <div className="plant-guide-home-qr-card">
          <div className="plant-guide-home-qr-label"><span><QrCode size={15} /> PLANT LIBRARY</span><span className="plant-guide-live-dot" /></div>
          <div className="plant-guide-home-qr-box"><QRCodeSVG value={pageUrl('/plants')} size={176} level="H" includeMargin title={isArabic ? 'رمز QR لدليل النباتات' : 'QR code to the plant guide'} /></div>
        </div>
        <div className="plant-guide-qr-leaf leaf-one"><Leaf size={28} /></div>
        <div className="plant-guide-qr-leaf leaf-two"><Sprout size={25} /></div>
      </div>
    </div>
  </section>;
}

export function PlantGuidePage({ lang }: { lang: GuideLanguage }) {
  const isArabic = lang === 'ar';
  const plants = useCurrentPlants();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => [...new Set(plants.map((plant) => plant.categoryAr.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, isArabic ? 'ar' : 'en'))
    .map((name) => ({ name, count: plants.filter((plant) => plant.categoryAr.trim() === name).length })), [plants, isArabic]);
  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    return plants.filter((plant) => {
      const matchesCategory = category === 'all' || plant.categoryAr.trim() === category;
      const searchable = `${plant.nameAr} ${plant.nameEn || ''} ${plant.scientificName || ''} ${plant.categoryAr || ''}`;
      return matchesCategory && (!query || normalize(searchable).includes(query));
    });
  }, [plants, search, category]);

  return <main className="plant-guide-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang}>
    <section className="plant-guide-list-hero">
      <div className="plant-guide-list-hero-inner">
        <div className="plant-guide-list-copy">
          <div className="plant-guide-kicker"><BookOpen size={14} /> {isArabic ? 'دليل النباتات' : 'Plant guide'}</div>
          <h1>{isArabic ? <>دليل النباتات.<br /><span>كما أُدخلت.</span></> : <>Plant records.<br /><span>Exactly as entered.</span></>}</h1>
          <p>{isArabic ? 'يعرض كل سجل ما أُدخل لهذه النبتة فقط. الحقول الاختيارية الفارغة لا تظهر ولا تُستبدل بمعلومات افتراضية.' : 'Each record shows only the details entered for that plant. Blank optional fields stay blank; nothing is filled in automatically.'}</p>
          <div className="plant-guide-list-stats"><span><strong>{plants.length}</strong> {isArabic ? 'نبتة' : 'plants'}</span><span>{isArabic ? 'الأقسام مرتبطة بالنباتات المضافة' : 'Categories come from added plants'}</span><span>{isArabic ? 'عربي وإنجليزي' : 'Arabic and English'}</span></div>
        </div>
        <div className="plant-guide-list-hero-art" aria-hidden="true"><div className="guide-art-disc"><Leaf size={80} strokeWidth={0.9} /></div><span className="guide-art-label guide-art-label-top">{isArabic ? 'سجل النبتة' : 'PLANT RECORD'}</span><span className="guide-art-label guide-art-label-bottom">{isArabic ? 'تفاصيل أدخلها المستخدم' : 'OWNER-ENTERED DETAILS'}</span><i className="guide-art-ring guide-art-ring-one" /><i className="guide-art-ring guide-art-ring-two" /></div>
      </div>
    </section>

    <section className="plant-guide-catalog-wrap">
      <div className="plant-guide-catalog-head">
        <div><span className="plant-guide-kicker">{isArabic ? 'كتالوج النباتات' : 'PLANT CATALOG'}</span><h2>{isArabic ? 'اكتشف نبتتك' : 'Find your plant'}</h2><p>{isArabic ? 'الأسماء والتفاصيل المعروضة هي البيانات التي أُدخلت لكل سجل.' : 'Names and details shown here are the values entered for each record.'}</p></div>
        <label className="plant-guide-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isArabic ? 'ابحث بالاسم أو التصنيف…' : 'Search name or category…'} aria-label={isArabic ? 'ابحث في النباتات' : 'Search plants'} /><span>{filtered.length}</span>{search && <button type="button" onClick={() => setSearch('')} aria-label={isArabic ? 'مسح البحث' : 'Clear search'}><X size={14} /></button>}</label>
      </div>
      <div className="plant-guide-category-pills"><button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>{isArabic ? 'كل النباتات' : 'All plants'} <span>{plants.length}</span></button>{categories.map((item) => <button key={item.name} className={category === item.name ? 'active' : ''} onClick={() => setCategory(item.name)}>{categoryLabel(item.name, lang)}<span>{item.count}</span></button>)}</div>
      {filtered.length ? <div className="plant-guide-grid">{filtered.map((plant) => {
        const accent = accentFor();
        return <div className="plant-guide-card-frame" key={plant.id} style={{ '--plant-accent': accent } as CSSProperties}>
          <Link className="plant-guide-card" href={`/plants/${encodeURIComponent(plant.id)}`}>
            <PlantImage plant={plant} lang={lang} />
            <div className="plant-guide-card-copy">{plant.categoryAr && <span className="plant-guide-card-category">{categoryLabel(plant.categoryAr, lang)}</span>}<h3>{plant.nameAr}</h3>{plant.nameEn && <span className="plant-card-name-en" dir="ltr">{plant.nameEn}</span>}<em>{plant.scientificName}</em><span className="plant-guide-card-bottom">{isArabic ? 'تفاصيل النبتة' : 'Plant details'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</span></div>
          </Link>
        </div>;
      })}</div> : <div className="plant-guide-empty"><Leaf size={26} />{plants.length ? <><h3>{isArabic ? 'لم نعثر على نبتة بهذا الاسم' : 'No plants found'}</h3><p>{isArabic ? 'جرّب كلمة بحث أخرى أو أزل مرشح القسم.' : 'Try another search or clear the category filter.'}</p><button onClick={() => { setSearch(''); setCategory('all'); }}>{isArabic ? 'إظهار كل النباتات' : 'Show all plants'}</button></> : <><h3>{isArabic ? 'لا توجد نباتات مضافة بعد' : 'No plants added yet'}</h3><p>{isArabic ? 'عند إضافة النباتات من إدارة دليل النباتات ستظهر تفاصيلها هنا كما أُدخلت.' : 'Plants added in Plant guide management will appear here exactly as entered.'}</p></>}</div>}
    </section>
  </main>;
}

const careFieldsFor = (plant: GuidePlant, lang: GuideLanguage) => {
  const isArabic = lang === 'ar';
  return [
    { key: 'planting-season', label: isArabic ? 'موعد الزراعة' : 'Planting time', value: (isArabic ? plant.plantingSeasonAr : plant.plantingSeasonEn) || '' },
    { key: 'climate-light', label: isArabic ? 'الطقس والإضاءة' : 'Weather and light', value: (isArabic ? plant.preferredClimateAr : plant.preferredClimateEn) || '' },
    { key: 'soil', label: isArabic ? 'التربة المناسبة' : 'Suitable soil', value: (isArabic ? plant.soilTypeAr : plant.soilTypeEn) || '' },
  ].filter((field) => field.value.trim());
};

export function PlantDetailPage({ lang }: { lang: GuideLanguage }) {
  const isArabic = lang === 'ar';
  const [, params] = useRoute('/plants/:plantId');
  const plants = useCurrentPlants();
  const plant = plants.find((item) => item.id === decodeURIComponent(params?.plantId || ''));
  const cardRef = useRef<HTMLElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  if (!plant) return <main className="plant-guide-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang}><section className="plant-guide-not-found"><div className="plant-guide-not-found-icon"><Leaf size={30} /></div><span className="plant-guide-kicker">{isArabic ? 'سجل النبتة' : 'PLANT RECORD'}</span><h1>{isArabic ? 'لم نعثر على هذا السجل' : 'Plant record not found'}</h1><p>{isArabic ? 'قد يكون الرابط قديمًا أو أن السجل غير موجود في القائمة.' : 'This link may be outdated, or the record is no longer in the list.'}</p><Link className="plant-guide-home-button" href="/plants">{isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}{isArabic ? 'العودة إلى دليل النباتات' : 'Back to plant guide'}</Link></section></main>;

  const accent = accentFor();
  const qrUrl = plantUrl(plant.id);
  const description = isArabic ? plant.descriptionAr : plant.descriptionEn;
  const careFields = careFieldsFor(plant, lang);
  const downloadCard = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      await document.fonts?.ready;
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(cardRef.current, { scale: 3, backgroundColor: '#f4f2e9', useCORS: true, allowTaint: false, logging: false });
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [148, 105], compress: true });
      const pageWidth = 148;
      const pageHeight = 105;
      const scale = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
      const width = canvas.width * scale;
      const height = canvas.height * scale;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (pageWidth - width) / 2, (pageHeight - height) / 2, width, height, undefined, 'FAST');
      pdf.save(`qadri-${safeFilename(plant.nameAr)}-plant-card.pdf`);
    } catch (error) {
      console.error('Plant card PDF export failed', error);
      setDownloadError(isArabic ? 'تعذر تنزيل البطاقة الآن. أعد المحاولة بعد تحميل الصفحة بالكامل.' : 'The card could not be downloaded. Please try again after the page finishes loading.');
    } finally {
      setDownloading(false);
    }
  };

  return <main className="plant-guide-page plant-detail-page" dir={isArabic ? 'rtl' : 'ltr'} lang={lang} style={{ '--plant-accent': accent } as CSSProperties}>
    <div className="plant-detail-topbar"><Link href="/plants">{isArabic ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}{isArabic ? 'العودة إلى دليل النباتات' : 'Back to plant guide'}</Link><span>{isArabic ? 'سجل النبتة' : 'PLANT RECORD'}</span></div>
    <section className="plant-detail-hero">
      <div className="plant-detail-hero-copy"><span className="plant-guide-kicker"><Sprout size={14} /> {isArabic ? 'بطاقة تعريف نباتية' : 'Plant profile'}</span><h1>{plant.nameAr}</h1>{plant.nameEn && <p className="plant-detail-name-en" dir="ltr">{plant.nameEn}</p>}<em>{plant.scientificName}</em>{plant.categoryAr && <span className="plant-detail-category">{categoryLabel(plant.categoryAr, lang)}</span>}<div className="plant-detail-hero-actions"><button className="plant-guide-download-button" onClick={downloadCard} disabled={downloading}><Download size={16} />{downloading ? (isArabic ? 'يتم تجهيز البطاقة…' : 'Preparing card…') : (isArabic ? 'تنزيل بطاقة PDF' : 'Download PDF card')}</button><a className="plant-guide-secondary-button" href={qrUrl} target="_blank" rel="noreferrer"><QrCode size={15} /> {isArabic ? 'رابط صفحة النبات' : 'Plant page link'}</a></div>{downloadError && <p className="plant-guide-download-error" role="alert">{downloadError}</p>}</div>
      <PlantImage plant={plant} className="plant-detail-main-image" lang={lang} />
    </section>

    {description && <section className="plant-detail-section plant-entered-descriptions"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><BookOpen size={14} /> {isArabic ? 'وصف النبتة' : 'Plant description'}</span><h2>{isArabic ? 'الوصف' : 'Description'}</h2></div><div className="plant-evidence-language-grid is-single"><article dir={lang}><h3>{isArabic ? 'الوصف بالعربية' : 'Description in English'}</h3><p>{description}</p></article></div></section>}

    {careFields.length > 0 && <section className="plant-detail-section plant-entered-care"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><Sprout size={14} /> {isArabic ? 'معلومات العناية' : 'Plant care'}</span><h2>{isArabic ? 'معلومات الزراعة' : 'Growing information'}</h2></div><div className="plant-care-field-grid">{careFields.map((field) => <article key={field.key}><h3>{field.label}</h3><p dir={lang}>{field.value}</p></article>)}</div></section>}

    <section className="plant-card-download-section"><div className="plant-detail-section-heading"><span className="plant-guide-kicker"><QrCode size={14} /> {isArabic ? 'بطاقة قابلة للطباعة' : 'Printable card'}</span><h2>{isArabic ? 'بطاقة تعريف النبات' : 'Plant identification card'}</h2><p>{isArabic ? 'بطاقة مستطيلة أفقية بمقاس A6 ‏(148 × 105 مم)، تعرض البيانات المدخلة فقط.' : 'Landscape A6 card (148 × 105 mm) showing only entered plant details.'}</p></div>
      <article ref={cardRef} className="plant-passport-card" style={{ '--plant-accent': accent } as CSSProperties}>
        <div className="plant-passport-card-copy"><span className="plant-passport-brand">{isArabic ? 'بطاقة النبتة' : 'Plant card'}</span><h3>{plant.nameAr}</h3>{plant.nameEn && <span className="plant-passport-name-en" dir="ltr">{plant.nameEn}</span>}<em>{plant.scientificName}</em>{plant.categoryAr && <span className="plant-passport-category">{categoryLabel(plant.categoryAr, lang)}</span>}
          {description && <div className="plant-passport-descriptions"><p dir={lang}>{description}</p></div>}
          {careFields.length > 0 && <div className="plant-passport-care-grid">{careFields.map((field) => <div className="plant-passport-care-field" key={field.key}><strong>{field.label}</strong><span dir={lang}>{field.value}</span></div>)}</div>}
        </div>
        <div className="plant-passport-qr"><div className="plant-passport-qr-frame"><QRCodeSVG value={qrUrl} size={150} level="H" includeMargin title={isArabic ? `رمز QR لصفحة ${plant.nameAr}` : `QR code for ${plant.nameAr}`} /></div><strong>{isArabic ? 'امسح لفتح صفحة النبتة' : 'Scan to open plant page'}</strong></div>
      </article>
    </section>
    <footer className="plant-detail-bottom"><Link href="/plants">{isArabic ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}{isArabic ? 'كل النباتات' : 'All plants'}</Link><Link href="/quotes">{isArabic ? 'طلب عرض سعر لهذه النبتة' : 'Request a quote for this plant'} {isArabic ? <ChevronLeft size={15} /> : <ArrowRight size={15} />}</Link></footer>
  </main>;
}
