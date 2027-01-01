import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ArrowLeft, ImagePlus, Leaf, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { Link } from 'wouter';
import { getUserAddedManagedPlantCategories, getUserAddedManagedPlants, MANAGED_PLANTS_STORAGE_KEY, saveManagedPlantCategories, saveManagedPlants, type ManagedPlant, type ManagedPlantCategory, type ManagedPlantDisease } from '@/data/managed-plants';
import { moveAdminEntityToTrash } from '@/lib/admin-document-storage';
import { uploadImageToSupabase } from '@/lib/supabase';
import './managed-catalog-care.css';

type PlantDraft = Pick<ManagedPlant, 'nameAr' | 'nameEn' | 'scientificName' | 'descriptionAr' | 'descriptionEn' | 'categoryId' | 'categoryAr' | 'image' | 'landscapeIcon' | 'plantingSeasonAr' | 'plantingSeasonEn' | 'preferredClimateAr' | 'preferredClimateEn' | 'soilTypeAr' | 'soilTypeEn' | 'diseases'>;
const FRUIT_TREES_CATEGORY = { categoryId: 'managed-category-fruit-trees', categoryAr: 'أشجار مثمرة' };
const freshDraft = (): PlantDraft => ({ nameAr: '', nameEn: '', scientificName: '', descriptionAr: '', descriptionEn: '', categoryId: FRUIT_TREES_CATEGORY.categoryId, categoryAr: FRUIT_TREES_CATEGORY.categoryAr, image: '', landscapeIcon: '', plantingSeasonAr: '', plantingSeasonEn: '', preferredClimateAr: '', preferredClimateEn: '', soilTypeAr: '', soilTypeEn: '', diseases: [] });
const emptyDisease = (): ManagedPlantDisease => ({ nameAr: '', nameEn: '', pathogen: '', signsAr: '', signsEn: '', managementAr: '', managementEn: '', image: '', imageCaption: '', sourceUrl: '' });
const newId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_ORIGIN = 'https://www.alqadrioffers.online';

function resolveCatalogImage(image: string): string {
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  if (image.startsWith('/api/images/')) {
    const origin = window.location.hostname.endsWith('alqadrioffers.online') ? window.location.origin : IMAGE_ORIGIN;
    return `${origin}${image}`;
  }
  return image;
}

export default function ManagedCatalogPage() {
  const [plants, setPlants] = useState<ManagedPlant[]>(getUserAddedManagedPlants);
  const [categories, setCategories] = useState<ManagedPlantCategory[]>(getUserAddedManagedPlantCategories);
  const [draft, setDraft] = useState<PlantDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [newCategory, setNewCategory] = useState('');
  const [notice, setNotice] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);
  const iconInput = useRef<HTMLInputElement>(null);
  const diseaseInputs = useRef<Array<HTMLInputElement | null>>([]);
  const categoryOptions = useMemo(() => [{ id: FRUIT_TREES_CATEGORY.categoryId, nameAr: FRUIT_TREES_CATEGORY.categoryAr }, ...categories.map((category) => ({ id: category.categoryId, nameAr: category.categoryAr }))], [categories]);
  const filtered = plants.filter((plant) => (categoryFilter === 'all' || plant.categoryId === categoryFilter) && (!search.trim() || `${plant.nameAr} ${plant.nameEn} ${plant.scientificName} ${plant.categoryAr}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())));

  const persist = (next: ManagedPlant[]) => {
    try {
      saveManagedPlants(next);
      setPlants(next);
      window.dispatchEvent(new Event('qadri-managed-plants-updated'));
      setNotice('تم حفظ التغييرات في هذا المتصفح.');
    } catch {
      setNotice('تعذر الحفظ: مساحة التخزين في المتصفح ممتلئة. استخدم صورًا أصغر أو انتظر ربط التخزين الدائم.');
    }
  };
  const persistCategories = (next: ManagedPlantCategory[]) => {
    saveManagedPlantCategories(next);
    setCategories(next);
    window.dispatchEvent(new Event('qadri-managed-plants-updated'));
    setNotice('تم حفظ تغييرات الأقسام في هذا المتصفح.');
  };
  const startNew = () => { setEditingId(null); setDraft(freshDraft()); setNotice(''); };
  const startEdit = (plant: ManagedPlant) => {
    setEditingId(plant.id);
    setDraft({ nameAr: plant.nameAr, nameEn: plant.nameEn, scientificName: plant.scientificName || '', descriptionAr: plant.descriptionAr || '', descriptionEn: plant.descriptionEn || '', categoryId: plant.categoryId, categoryAr: plant.categoryAr, image: plant.image || '', landscapeIcon: plant.landscapeIcon || '', plantingSeasonAr: plant.plantingSeasonAr || '', plantingSeasonEn: plant.plantingSeasonEn || '', preferredClimateAr: plant.preferredClimateAr || '', preferredClimateEn: plant.preferredClimateEn || '', soilTypeAr: plant.soilTypeAr || '', soilTypeEn: plant.soilTypeEn || '', diseases: (plant.diseases || []).map((disease) => ({ ...disease })) });
    setNotice('');
  };
  const acceptImage = (kind: 'image' | 'landscapeIcon') => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !draft) return;
    if (!file.type.startsWith('image/')) { setNotice('اختر ملف صورة صالحًا.'); event.target.value = ''; return; }
    if (file.size > MAX_IMAGE_BYTES) { setNotice('حجم الصورة أكبر من 2 ميغابايت. صغّر الصورة ثم أعد رفعها.'); event.target.value = ''; return; }
    void (async () => {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('تعذر قراءة الصورة.')); reader.readAsDataURL(file); });
        const path = `plants/${editingId || 'new'}/${kind}-${Date.now()}.jpg`;
        const url = await uploadImageToSupabase(dataUrl, path);
        setDraft((current) => current ? { ...current, [kind]: url } : current);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'تعذر رفع الصورة إلى Supabase Storage.');
      }
    })();
    event.target.value = '';
  };
  const acceptDiseaseImage = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !draft) return;
    if (!file.type.startsWith('image/')) { setNotice('اختر ملف صورة صالحًا.'); event.target.value = ''; return; }
    if (file.size > MAX_IMAGE_BYTES) { setNotice('حجم الصورة أكبر من 2 ميغابايت. صغّر الصورة ثم أعد رفعها.'); event.target.value = ''; return; }
    void (async () => {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('تعذر قراءة الصورة.')); reader.readAsDataURL(file); });
        const path = `plants/${editingId || 'new'}/disease-${index}-${Date.now()}.jpg`;
        const url = await uploadImageToSupabase(dataUrl, path);
        setDraft((current) => current ? { ...current, diseases: (current.diseases || []).map((disease, i) => i === index ? { ...disease, image: url } : disease) } : current);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'تعذر رفع صورة المرض إلى Supabase Storage.');
      }
    })();
    event.target.value = '';
  };
  const updateDisease = (index: number, key: keyof ManagedPlantDisease, value: string) => setDraft((current) => current ? { ...current, diseases: (current.diseases || []).map((disease, i) => i === index ? { ...disease, [key]: value } : disease) } : current);
  const addDisease = () => setDraft((current) => current ? { ...current, diseases: [...(current.diseases || []), emptyDisease()] } : current);
  const removeDisease = (index: number) => setDraft((current) => current ? { ...current, diseases: (current.diseases || []).filter((_, i) => i !== index) } : current);
  const addCategory = () => {
    const name = newCategory.trim();
    if (!name || !draft) return;
    const existing = categories.find((category) => category.categoryAr === name);
    if (existing) setDraft({ ...draft, categoryId: existing.categoryId, categoryAr: existing.categoryAr });
    else {
      const category = { categoryId: `category-${newId()}`, categoryAr: name, categoryEn: name, icon: 'leaf' as const, accent: '#557b67' };
      persistCategories([...categories, category]);
      setDraft({ ...draft, categoryId: category.categoryId, categoryAr: category.categoryAr });
    }
    setNewCategory('');
  };
  const addStandaloneCategory = () => {
    const name = newCategory.trim();
    if (!name || categories.some((category) => category.categoryAr === name)) return;
    persistCategories([...categories, { categoryId: `category-${newId()}`, categoryAr: name, categoryEn: name, icon: 'leaf', accent: '#557b67' }]);
    setNewCategory('');
  };
  const renameCategory = (category: ManagedPlantCategory, name: string) => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === category.categoryAr) return;
    persistCategories(categories.map((item) => item.categoryId === category.categoryId ? { ...item, categoryAr: trimmed, categoryEn: trimmed } : item));
    persist(plants.map((plant) => plant.categoryId === category.categoryId ? { ...plant, categoryAr: trimmed, categoryEn: trimmed } : plant));
  };
  const removeCategory = (category: ManagedPlantCategory) => {
    if (plants.some((plant) => plant.categoryId === category.categoryId)) { setNotice('لا يمكن حذف قسم يحتوي نباتات. انقل نباتاته إلى قسم آخر أولًا.'); return; }
    if (!window.confirm(`حذف القسم «${category.categoryAr}»؟`)) return;
    persistCategories(categories.filter((item) => item.categoryId !== category.categoryId));
  };
  const saveDraft = () => {
    if (!draft?.nameAr.trim() || !draft.scientificName.trim()) { setNotice('أدخل الاسم الشائع بالعربية والاسم العلمي قبل الحفظ.'); return; }
    if (!draft.categoryAr.trim()) { setNotice('اختر قسمًا للنبتة.'); return; }
    const current = editingId ? plants.find((plant) => plant.id === editingId) : undefined;
    const diseases = (draft.diseases || []).map((disease) => ({ nameAr: (disease.nameAr || '').trim(), nameEn: (disease.nameEn || '').trim() || undefined, pathogen: (disease.pathogen || '').trim() || undefined, signsAr: (disease.signsAr || '').trim() || undefined, signsEn: (disease.signsEn || '').trim() || undefined, managementAr: (disease.managementAr || '').trim() || undefined, managementEn: (disease.managementEn || '').trim() || undefined, image: (disease.image || '').trim() || undefined, imageCaption: (disease.imageCaption || '').trim() || undefined, sourceUrl: (disease.sourceUrl || '').trim() || undefined })).filter((disease) => disease.nameAr || disease.nameEn);
    const nextPlant: ManagedPlant = { ...current, ...draft, id: editingId || newId(), nameAr: draft.nameAr.trim(), nameEn: draft.nameEn.trim(), scientificName: draft.scientificName.trim(), categoryAr: draft.categoryAr.trim(), categoryEn: draft.categoryAr.trim(), source: 'plant', descriptionAr: draft.descriptionAr.trim(), descriptionEn: draft.descriptionEn.trim(), plantingSeasonAr: (draft.plantingSeasonAr || '').trim(), plantingSeasonEn: (draft.plantingSeasonEn || '').trim(), preferredClimateAr: (draft.preferredClimateAr || '').trim(), preferredClimateEn: (draft.preferredClimateEn || '').trim(), soilTypeAr: (draft.soilTypeAr || '').trim(), soilTypeEn: (draft.soilTypeEn || '').trim(), diseases: diseases.length ? diseases : undefined };
    persist(editingId ? plants.map((plant) => plant.id === editingId ? nextPlant : plant) : [nextPlant, ...plants]);
    setDraft(null); setEditingId(null);
  };
  const removePlant = (plant: ManagedPlant) => {
    if (!window.confirm(`نقل «${plant.nameAr}» إلى سجل المحذوفات؟ يمكنك استعادتها لاحقًا.`)) return;
    moveAdminEntityToTrash('plant', MANAGED_PLANTS_STORAGE_KEY, plant, 'plants');
    setPlants(plants.filter((item) => item.id !== plant.id));
    window.dispatchEvent(new Event('qadri-managed-plants-updated'));
    setNotice('تم نقل النبتة إلى سجل المحذوفات.');
    if (editingId === plant.id) setDraft(null);
  };
  const updateDraft = (key: keyof PlantDraft, value: string | number) => setDraft((current) => current ? { ...current, [key]: value } : current);

  return <main className="managed-catalog-page" dir="rtl">
    <header className="managed-catalog-header"><div><Link className="managed-back" href="/admin"><ArrowLeft size={16} /> لوحة الأدمن</Link><div className="eyebrow">QADRI AI / PLANT GUIDE</div><h1>إدارة دليل النباتات</h1><p className="page-desc">أضف الأقسام والنباتات الخاصة بك؛ سيظهر هذا الدليل في اختيار النباتات وعرض نبتة اليوم.</p></div><div className="managed-catalog-actions"><button className="btn" onClick={startNew}><Plus size={16} />إضافة نبتة</button></div></header>
    <div className="managed-catalog-toolbar"><label className="managed-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الاسم العلمي..." /></label><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">كل الأقسام</option>{categoryOptions.map((category) => <option key={category.id} value={category.id}>{category.nameAr}</option>)}</select><span>{filtered.length} نبتة · {categories.length} قسم</span></div>
    <section className="managed-category-panel"><div><strong>إدارة الأقسام</strong><small>أعد تسمية الأقسام أو احذف القسم الفارغ فقط.</small></div><div className="managed-category-list">{categories.map((category) => <div className="managed-category-row" key={category.categoryId}><input value={category.categoryAr} onChange={(event) => setCategories((current) => current.map((item) => item.categoryId === category.categoryId ? { ...item, categoryAr: event.target.value } : item))} onBlur={(event) => renameCategory(category, event.target.value)} /><button type="button" className="btn danger small" onClick={() => removeCategory(category)}><Trash2 size={13} />حذف</button></div>)}</div><div className="managed-category-add"><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="اسم قسم جديد" /><button type="button" className="btn secondary small" onClick={addStandaloneCategory} disabled={!newCategory.trim()}><Plus size={13} />إضافة قسم</button></div></section>
    {notice && <p className="managed-catalog-status" role="status">{notice}</p>}
    {filtered.length ? <div className="managed-plant-grid">{filtered.map((plant) => <article className="managed-plant-card" key={plant.id}><div className="managed-plant-photo">{plant.image ? <img src={resolveCatalogImage(plant.image)} alt={plant.nameAr} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <ImagePlus size={24} />}<span>{plant.categoryAr}</span></div><div className="managed-plant-copy"><strong>{plant.nameAr}</strong><em>{plant.scientificName || 'لم يضاف الاسم العلمي'}</em><p>{plant.descriptionAr || 'لا يوجد وصف بعد.'}</p><div className="managed-plant-actions"><button type="button" className="btn secondary small" onClick={() => startEdit(plant)}><Pencil size={14} />تعديل البيانات</button><button type="button" className="btn danger small" onClick={() => removePlant(plant)} aria-label={`حذف ${plant.nameAr}`}><Trash2 size={14} />حذف</button></div></div></article>)}</div> : <section className="managed-catalog-empty"><div><Leaf size={22} /></div><h2>لا توجد نباتات هنا بعد</h2><p>أضف أول نبتة، أو غيّر البحث والقسم.</p><button className="btn" onClick={startNew}><Plus size={15} />إضافة نبتة</button></section>}
    {draft && <div className="managed-editor-backdrop" onClick={() => setDraft(null)}><section className="managed-editor" onClick={(event) => event.stopPropagation()}><header><div><div className="eyebrow">PLANT DETAILS</div><h2>{editingId ? 'تعديل بيانات النبتة' : 'إضافة نبتة جديدة'}</h2></div><button className="icon-button" onClick={() => setDraft(null)} aria-label="إغلاق"><X size={17} /></button></header>
      <div className="managed-editor-fields">
        <label className="field"><span>الاسم الشائع بالعربي *</span><input value={draft.nameAr} onChange={(event) => updateDraft('nameAr', event.target.value)} placeholder="مثال: جود ستار" /></label>
        <label className="field"><span>الاسم الشائع بالإنجليزي</span><input dir="ltr" value={draft.nameEn} onChange={(event) => updateDraft('nameEn', event.target.value)} placeholder="Common name" /></label>
        <label className="field"><span>الاسم العلمي *</span><input dir="ltr" value={draft.scientificName} onChange={(event) => updateDraft('scientificName', event.target.value)} placeholder="Cupressus macrocarpa 'Goldcrest'" /></label>
        <label className="field"><span>القسم</span><select value={draft.categoryId} onChange={(event) => { const category = categoryOptions.find((item) => item.id === event.target.value); setDraft({ ...draft, categoryId: event.target.value, categoryAr: category?.nameAr || draft.categoryAr }); }}>{categoryOptions.map((category) => <option key={category.id} value={category.id}>{category.nameAr}</option>)}</select><div className="managed-category-add"><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="أو اكتب قسمًا جديدًا" /><button type="button" className="btn secondary small" onClick={addCategory} disabled={!newCategory.trim()}><Plus size={13} />إضافة القسم</button></div></label>
        <label className="field full"><span>الوصف بالعربي</span><textarea rows={3} value={draft.descriptionAr} onChange={(event) => updateDraft('descriptionAr', event.target.value)} placeholder="اكتب وصف النبتة بنفسك؛ سيُدرج كما هو في عرض السعر." /></label>
        <label className="field full"><span>Description in English</span><textarea dir="ltr" rows={3} value={draft.descriptionEn} onChange={(event) => updateDraft('descriptionEn', event.target.value)} placeholder="Optional English description" /></label>
        <div className="managed-plant-care-fields">
          <div className="managed-care-block"><strong>موعد الزراعة</strong><label><span>العربية</span><input value={draft.plantingSeasonAr || ''} onChange={(event) => updateDraft('plantingSeasonAr', event.target.value)} placeholder="مثال: الخريف المعتدل أو أوائل الربيع" /></label><label><span>English</span><input dir="ltr" value={draft.plantingSeasonEn || ''} onChange={(event) => updateDraft('plantingSeasonEn', event.target.value)} placeholder="Mild autumn or early spring" /></label></div>
          <div className="managed-care-block"><strong>الطقس والإضاءة</strong><label><span>العربية</span><input value={draft.preferredClimateAr || ''} onChange={(event) => updateDraft('preferredClimateAr', event.target.value)} placeholder="مثال: شمس كاملة أو نصف ظل" /></label><label><span>English</span><input dir="ltr" value={draft.preferredClimateEn || ''} onChange={(event) => updateDraft('preferredClimateEn', event.target.value)} placeholder="Full sun or partial shade" /></label></div>
          <div className="managed-care-block"><strong>التربة المناسبة</strong><label><span>العربية</span><input value={draft.soilTypeAr || ''} onChange={(event) => updateDraft('soilTypeAr', event.target.value)} placeholder="مثال: تربة جيدة التصريف" /></label><label><span>English</span><input dir="ltr" value={draft.soilTypeEn || ''} onChange={(event) => updateDraft('soilTypeEn', event.target.value)} placeholder="Well-drained soil" /></label></div>
        </div>
        <div className="managed-plant-diseases">
          <div className="managed-diseases-head"><div><strong>الأمراض المحتملة وصور المرض</strong><p>تظهر هذه الأمراض في صفحة النبتة العامة بنفس شكل صفحة مس فلورا. أضف صورة الأعراض فقط إذا كانت صحيحة لهذا المرض.</p></div><button type="button" className="btn secondary small" onClick={addDisease}><Plus size={14} />إضافة مرض</button></div>
          {(draft.diseases || []).map((disease, index) => <div className="managed-disease-card" key={index}>
            <div className="managed-disease-card-head"><strong>مرض {index + 1}</strong><button type="button" className="btn danger small" onClick={() => removeDisease(index)}><Trash2 size={13} />حذف المرض</button></div>
            <label className="field"><span>اسم المرض بالعربي *</span><input value={disease.nameAr || ''} onChange={(event) => updateDisease(index, 'nameAr', event.target.value)} placeholder="مثال: لفحة البقس" /></label>
            <label className="field"><span>اسم المرض بالإنجليزي</span><input dir="ltr" value={disease.nameEn || ''} onChange={(event) => updateDisease(index, 'nameEn', event.target.value)} placeholder="Box blight" /></label>
            <label className="field"><span>المسبب العلمي</span><input dir="ltr" value={disease.pathogen || ''} onChange={(event) => updateDisease(index, 'pathogen', event.target.value)} placeholder="Calonectria pseudonaviculata" /></label>
            <label className="field full"><span>العلامات المحتملة بالعربي</span><textarea rows={2} value={disease.signsAr || ''} onChange={(event) => updateDisease(index, 'signsAr', event.target.value)} placeholder="كيف يبدو المرض على النبتة؟" /></label>
            <label className="field full"><span>Possible signs in English</span><textarea dir="ltr" rows={2} value={disease.signsEn || ''} onChange={(event) => updateDisease(index, 'signsEn', event.target.value)} placeholder="How the disease appears on the plant" /></label>
            <label className="field full"><span>الإدارة والوقاية بالعربي</span><textarea rows={2} value={disease.managementAr || ''} onChange={(event) => updateDisease(index, 'managementAr', event.target.value)} placeholder="ماذا نفعل عند الاشتباه؟" /></label>
            <label className="field full"><span>Management in English</span><textarea dir="ltr" rows={2} value={disease.managementEn || ''} onChange={(event) => updateDisease(index, 'managementEn', event.target.value)} placeholder="What to do when suspected" /></label>
            <div className="managed-disease-image-row">
              <label className="field"><span>رابط صورة المرض (اختياري)</span><input dir="ltr" value={disease.image || ''} onChange={(event) => updateDisease(index, 'image', event.target.value)} placeholder="https://…" /></label>
              <input ref={(el) => { diseaseInputs.current[index] = el; }} type="file" accept="image/*" hidden onChange={acceptDiseaseImage(index)} />
              <button type="button" className="btn secondary small" onClick={() => diseaseInputs.current[index]?.click()}><Upload size={14} />رفع صورة المرض</button>
              {disease.image && <div className="managed-upload-preview"><img src={resolveCatalogImage(disease.image)} alt="معاينة صورة المرض" /><button type="button" className="icon-button" onClick={() => updateDisease(index, 'image', '')} aria-label="إزالة صورة المرض"><Trash2 size={14} /></button></div>}
            </div>
            <label className="field"><span>تعليق الصورة ومصدرها</span><input value={disease.imageCaption || ''} onChange={(event) => updateDisease(index, 'imageCaption', event.target.value)} placeholder="مثال: أعراض اللفحة على الأوراق — تصوير: …" /></label>
            <label className="field"><span>رابط مصدر الصورة/المرض</span><input dir="ltr" value={disease.sourceUrl || ''} onChange={(event) => updateDisease(index, 'sourceUrl', event.target.value)} placeholder="https://…" /></label>
          </div>)}
          {!(draft.diseases || []).length && <p className="managed-diseases-empty">لا توجد أمراض مضافة لهذه النبتة بعد. اضغط «إضافة مرض» عند الحاجة.</p>}
        </div>
        <div className="managed-upload-panel"><div><strong>صورة النبتة</strong><p>الصورة التعريفية في صفحة الكتالوج.</p></div><input ref={photoInput} type="file" accept="image/*" hidden onChange={acceptImage('image')} /><button className="btn secondary small" onClick={() => photoInput.current?.click()}><Upload size={14} />رفع صورة</button>{draft.image && <div className="managed-upload-preview"><img src={resolveCatalogImage(draft.image)} alt="معاينة صورة النبتة" /><button className="icon-button" onClick={() => updateDraft('image', '')} aria-label="إزالة صورة النبتة"><Trash2 size={14} /></button></div>}</div>
        <div className="managed-upload-panel"><div><strong>أيقونة Landscape الخاصة بالنبتة</strong><p>ارفع الأيقونة فقط هنا؛ حجمها وشكلها ومساحتها تتحكم بها لاحقًا من محرر الـLandscape لكل عرض سعر.</p></div><input ref={iconInput} type="file" accept="image/*" hidden onChange={acceptImage('landscapeIcon')} /><button className="btn secondary small" onClick={() => iconInput.current?.click()}><Upload size={14} />رفع الأيقونة</button>{draft.landscapeIcon && <div className="managed-upload-preview icon-preview"><img src={draft.landscapeIcon} alt="معاينة أيقونة Landscape" /><button className="icon-button" onClick={() => updateDraft('landscapeIcon', '')} aria-label="إزالة الأيقونة"><Trash2 size={14} /></button></div>}</div>
      </div>{notice && <p className="managed-catalog-status" role="alert">{notice}</p>}<footer><button className="btn secondary" onClick={() => setDraft(null)}>إلغاء</button><button className="btn" onClick={saveDraft}><Plus size={15} />حفظ النبتة</button></footer>
    </section></div>}
  </main>;
}
