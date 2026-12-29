import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Check, Droplets, Leaf, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { getCurrentAccount } from '@/lib/user-account';
import { getGuestId } from '@/lib/guest-identity';
import { getCurrentAccessToken } from '@/lib/supabase';
import { fetchAiEntitlements, type AiEntitlementStatus } from '@/lib/ai-entitlements';
import SubscriptionPaywall from '@/components/subscription-paywall';
import { createIrrigationPlanForFirstWatering, getActiveIrrigationPlan, IRRIGATION_ALLOWED_SOURCE_URLS, scheduleFirstWaterAt, setActiveIrrigationPlan, type IrrigationActivePlan, type IrrigationCitation } from '@/lib/irrigation-plan';
import './irrigation-plan-page.css';

const MAX_IMAGE_RAW_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_ENCODED_BYTES = 1_350_000;
type ImageKind = 'soil' | 'plant';
type IrrigationFactors = {
  locationType: string;
  cultivar: string;
  plantAge: string;
  plantSize: string;
  seasonMonth: string;
  weatherConditions: string;
  soilMoisturePercent: number;
  soilType: string;
  healthStatus: string;
  growthStage: string;
  irrigationSystem: string;
};
type FactorDraft = Omit<IrrigationFactors, 'soilMoisturePercent'> & { soilMoisturePercent: string };
const emptyFactors: FactorDraft = { locationType: '', cultivar: '', plantAge: '', plantSize: '', seasonMonth: '', weatherConditions: '', soilMoisturePercent: '', soilType: '', healthStatus: '', growthStage: '', irrigationSystem: '' };
const factorFields: { key: Exclude<keyof FactorDraft, 'soilMoisturePercent'>; label: string; placeholder: string }[] = [
  { key: 'locationType', label: 'مكان النبات', placeholder: 'داخلي أو خارجي' },
  { key: 'cultivar', label: 'الاسم والصنف', placeholder: 'مثال: ليمون ماير' },
  { key: 'plantAge', label: 'عمر النبات', placeholder: 'مثال: 3 سنوات' },
  { key: 'plantSize', label: 'حجم النبات', placeholder: 'ارتفاع/حجم التاج/انتشار الجذور' },
  { key: 'seasonMonth', label: 'الشهر والفصل', placeholder: 'مثال: تموز، صيف' },
  { key: 'weatherConditions', label: 'الظروف الجوية', placeholder: 'حرارة، رطوبة، رياح، شمس' },
  { key: 'soilType', label: 'نوع التربة', placeholder: 'رملية، طينية، طميية...' },
  { key: 'healthStatus', label: 'الحالة الصحية', placeholder: 'سليم أو أعراض ظاهرة' },
  { key: 'growthStage', label: 'مرحلة النمو', placeholder: 'إزهار، إثمار، خضري، سكون' },
  { key: 'irrigationSystem', label: 'نظام الري', placeholder: 'تنقيط، رش، يدوي...' },
];
type DraftPlant = {
  id: string;
  plantName: string;
  country: string;
  region: string;
  stage: string;
  soilImageDataUrl: string;
  plantImageDataUrl?: string;
  soilFileName: string;
  plantFileName: string;
  factors: IrrigationFactors;
};
type PlantAnalysis = {
  id: string;
  litersPerPlant: number;
  intervalDays: number;
  recommendationAr: string;
  citations: IrrigationCitation[];
};
type IrrigationResult = { summaryAr: string; plants: PlantAnalysis[] };
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('تعذرت قراءة الصورة.'));
    reader.readAsDataURL(blob);
  });
}
async function readImage(file: File): Promise<string> {
  if (!file.type.match(/^image\/(jpeg|png|webp)$/)) throw new Error('استخدم صورة بصيغة JPG أو PNG أو WebP.');
  if (file.size > MAX_IMAGE_RAW_BYTES) throw new Error('حجم الصورة الأصلية كبير؛ اختر صورة أصغر من 15 ميغابايت.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('تعذّر فتح الصورة.'); }
  try {
    let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    let quality = 0.82;
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('تعذّر تجهيز الصورة للتحليل.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const compressed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (compressed && compressed.size <= MAX_IMAGE_ENCODED_BYTES) return await blobToDataUrl(compressed);
      if (compressed && attempt >= 5) quality = Math.max(0.55, quality - 0.08);
      else { scale *= 0.82; quality = Math.max(0.62, quality - 0.04); }
    }
    throw new Error('تعذّر ضغط الصورة إلى حجم مناسب. جرّب صورة أصغر.');
  } finally { bitmap.close(); }
}
function validCitation(value: unknown): value is IrrigationCitation {
  if (!value || typeof value !== 'object') return false;
  const citation = value as Partial<IrrigationCitation>;
  return typeof citation.title === 'string' && citation.title.trim().length > 2
    && typeof citation.url === 'string' && IRRIGATION_ALLOWED_SOURCE_URLS.has(citation.url);
}
function validAiBatchResult(value: unknown, expectedIds: string[]): value is IrrigationResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as { summaryAr?: unknown; plants?: unknown };
  if (typeof result.summaryAr !== 'string' || result.summaryAr.trim().length < 8 || !Array.isArray(result.plants) || result.plants.length !== expectedIds.length) return false;
  const ids = new Set<string>();
  for (const entry of result.plants) {
    if (!entry || typeof entry !== 'object') return false;
    const plant = entry as { id?: unknown; litersPerPlant?: unknown; intervalDays?: unknown; recommendationAr?: unknown; citations?: unknown };
    if (typeof plant.id !== 'string' || !expectedIds.includes(plant.id) || ids.has(plant.id)) return false;
    if (typeof plant.litersPerPlant !== 'number' || !Number.isFinite(plant.litersPerPlant) || plant.litersPerPlant <= 0 || plant.litersPerPlant > 5000) return false;
    if (typeof plant.intervalDays !== 'number' || !Number.isInteger(plant.intervalDays) || plant.intervalDays < 1 || plant.intervalDays > 90) return false;
    if (typeof plant.recommendationAr !== 'string' || plant.recommendationAr.trim().length < 3) return false;
    if (!Array.isArray(plant.citations) || plant.citations.length < 1 || plant.citations.length > 4 || !plant.citations.every(validCitation)) return false;
    ids.add(plant.id);
  }
  return ids.size === expectedIds.length;
}
function validBatchResult(value: unknown, expectedIds: string[]): value is IrrigationResult {
  if (!validAiBatchResult(value, expectedIds)) return false;
  return (value as IrrigationResult).plants.every((plant) => Number.isFinite(plant.litersPerPlant) && plant.litersPerPlant > 0 && plant.litersPerPlant <= 5000 && Number.isInteger(plant.intervalDays) && plant.intervalDays >= 1 && plant.intervalDays <= 90);
}
function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function defaultFirstWaterDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localDateString(date);
}
function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `plant-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function imageLabel(kind: ImageKind, fileName: string) {
  return fileName || (kind === 'soil' ? 'مطلوبة للتحليل · JPG أو PNG أو WebP' : 'مطلوبة للتحليل · ملاحظة حالة النبات');
}
function errorText(code: string) {
  if (code === 'SUBSCRIPTION_REQUIRED' || code === '402') return 'تحليل AI لخطة الري يتطلب الاشتراك.';
  if (code === 'AI_NOT_CONFIGURED' || code === 'AI_VISION_UNAVAILABLE') return 'تحليل الصور غير متاح حاليًا في تكامل AI المرتبط. لن نعرض خطة تخمينية.';
  if (code === 'INVALID_AI_RESPONSE') return 'لم يكتمل تحليل كل النباتات. تأكد من كتابة نوع النبات وعمره أو مرحلة نموه بوضوح، ثم أعد المحاولة؛ لن تُحفظ خطة ناقصة.';
  return 'تعذر إكمال تحليل الري الآن. تحقق من الصور والاتصال، ثم أعد المحاولة؛ لم تُنشأ خطة ناقصة.';
}
export default function IrrigationPlanPage() {
  const account = getCurrentAccount();
  const guestId = getGuestId();
  const [entitlement, setEntitlement] = useState<AiEntitlementStatus | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  useEffect(() => { const controller = new AbortController(); fetchAiEntitlements(account?.id || guestId, controller.signal, !account).then(setEntitlement).catch(() => undefined); return () => controller.abort(); }, [account?.id, guestId]);
  const [plantName, setPlantName] = useState(() => new URLSearchParams(window.location.search).get('plantName') || '');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [stage, setStage] = useState('');
  const [factorDraft, setFactorDraft] = useState<FactorDraft>(emptyFactors);
  const [soilImage, setSoilImage] = useState('');
  const [soilFileName, setSoilFileName] = useState('');
  const [plantImage, setPlantImage] = useState('');
  const [plantFileName, setPlantFileName] = useState('');
  const [drafts, setDrafts] = useState<DraftPlant[]>([]);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [busy, setBusy] = useState(false);
  const [activating, setActivating] = useState(false);
  const [result, setResult] = useState<IrrigationResult | null>(null);
  const [reminderTime, setReminderTime] = useState('08:00');
  const [firstWaterDate, setFirstWaterDate] = useState(defaultFirstWaterDate);
  const [activationMessage, setActivationMessage] = useState('');
  const [activePlan, setActivePlan] = useState<IrrigationActivePlan | null>(() => getActiveIrrigationPlan());

  const changeImage = (kind: ImageKind) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void readImage(file).then((image) => {
      if (kind === 'soil') { setSoilImage(image); setSoilFileName(file.name); }
      else { setPlantImage(image); setPlantFileName(file.name); }
      setImageError('');
      setError('');
      setResult(null);
    }).catch((reason: unknown) => setImageError(reason instanceof Error ? reason.message : 'تعذر تحميل الصورة.'));
  };
  const addPlant = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setActivationMessage('');
    if (!plantName.trim()) { setError('اكتب اسم النبات قبل إضافته.'); return; }
    if (!country.trim()) { setError('اكتب الدولة حتى يكون التحليل مرتبطًا بالموقع.'); return; }
    if (!stage.trim()) { setError('اكتب مرحلة نمو النبات قبل إضافته.'); return; }
    if (!soilImage) { setError('ارفع صورة التربة لهذا النبات أولًا.'); return; }
    if (!plantImage) { setError('ارفع صورة النبتة لهذا النبات حتى يعتمد التحليل على الصورتين.'); return; }
    if (factorFields.some(({ key }) => !factorDraft[key].trim()) || !factorDraft.soilMoisturePercent.trim()) { setError('أدخل عوامل النبات والتربة والطقس ونظام الري قبل إضافة النبتة.'); return; }
    const soilMoisturePercent = Number(factorDraft.soilMoisturePercent);
    if (!Number.isFinite(soilMoisturePercent) || soilMoisturePercent < 0 || soilMoisturePercent > 100) { setError('أدخل رطوبة تربة حالية بين 0 و100%.'); return; }
    const factors = { ...factorDraft, soilMoisturePercent } as IrrigationFactors;
    const item: DraftPlant = {
      id: makeId(), plantName: plantName.trim(), country: country.trim(), region: region.trim(), stage: stage.trim(),
      soilImageDataUrl: soilImage, ...(plantImage ? { plantImageDataUrl: plantImage } : {}),
      soilFileName, plantFileName, factors,
    };
    setDrafts((current) => [...current, item]);
    setPlantName('');
    setSoilImage(''); setSoilFileName('');
    setPlantImage(''); setPlantFileName('');
    setFactorDraft(emptyFactors);
    setImageError(''); setResult(null); setError('');
  };
  const removePlant = (id: string) => {
    setDrafts((current) => current.filter((item) => item.id !== id));
    setResult(null); setError(''); setActivationMessage('');
  };
  const analyze = async () => {
    if (!drafts.length) { setError('أضف نباتًا واحدًا على الأقل قبل التحليل.'); return; }
    setError(''); setResult(null); setActivationMessage(''); setBusy(true);
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch('/api/agriculture-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({
          ...(account ? { accountId: account.id } : { guestId }),
          context: 'irrigation-plan',
          message: `حلل عوامل الري المدخلة لكل نبات مع صورة التربة وصورة النبتة، وأعد كمية الماء والفاصل المناسبين بناءً عليها. لا تتجاهل أي عامل. عدد النباتات: ${drafts.length}. أعد بندًا لكل معرّف مرفق.`,
          irrigationPlants: drafts.map(({ id, plantName: name, country: countryName, region: area, stage: growthStage, factors, soilImageDataUrl, plantImageDataUrl }) => ({
            id, plantName: name, country: countryName, region: area, stage: growthStage, factors, soilImageDataUrl,
            ...(plantImageDataUrl ? { plantImageDataUrl } : {}),
          })),
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string; result?: unknown } | null;
      if (response.status === 402) { setPaywallOpen(true); void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined); return; }
      if (!response.ok) throw new Error(payload?.error || 'AI_UNAVAILABLE');
      void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined);
      const ai = payload?.result;
      if (!validBatchResult(ai, drafts.map((item) => item.id))) throw new Error('INVALID_AI_RESPONSE');
      setResult(ai);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : '';
      setError(errorText(code));
    } finally { setBusy(false); }
  };
  const activatePlan = async () => {
    if (!result || !validBatchResult(result, drafts.map((item) => item.id))) {
      setResult(null);
      setError('لا يمكن تفعيل التذكيرات قبل اكتمال نتيجة موثقة وصالحة لكل النباتات. أعد التحليل بعد التحقق من المدخلات.');
      return;
    }
    const firstWaterAt = scheduleFirstWaterAt(firstWaterDate, reminderTime);
    if (!firstWaterAt || new Date(firstWaterAt).getTime() <= Date.now()) {
      setError('اختار تاريخ ووقتًا مستقبليًا لأول سقاية؛ لا يمكن جدولة تنبيه بموعد مضى.');
      return;
    }
    setActivating(true); setError(''); setActivationMessage('');
    let notificationsEnabled = false;
    try {
      if ('Notification' in window) {
        const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
        notificationsEnabled = permission === 'granted';
      }
    } catch { notificationsEnabled = false; }
    try {
      const now = new Date();
      const plan = createIrrigationPlanForFirstWatering({
        id: makeId(), summaryAr: result.summaryAr, firstWaterAt, reminderTime, notificationsEnabled, now,
        plants: drafts.map((draft) => {
          const analysis = result.plants.find((item) => item.id === draft.id)!;
          return {
            id: draft.id, plantName: draft.plantName, country: draft.country, region: draft.region, stage: draft.stage,
            litersPerPlant: analysis.litersPerPlant, intervalDays: analysis.intervalDays,
            recommendationAr: analysis.recommendationAr, citations: analysis.citations,
          };
        }),
      });
      setActiveIrrigationPlan(plan);
      setActivePlan(plan);
      const firstDateLabel = new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(plan.firstWaterAt!));
      setActivationMessage(`${notificationsEnabled ? 'تم حفظ الخطة وتفعيل إشعارات المتصفح.' : 'تم حفظ الخطة، لكن إشعارات المتصفح غير مفعّلة.'} أول موعد سقاية: ${firstDateLabel}. بعد تسجيل السقي لكل نبتة، يحسب التطبيق الموعد التالي من القياسات المدخلة.`);
    } catch {
      setError('تعذر حفظ الخطة في ملفك؛ لم يتم تأكيد تفعيلها.');
    } finally { setActivating(false); }
  };

  return <main className="irrigation-new" dir="rtl">
    <section className="irrigation-hero">
      <div className="irrigation-hero-copy">
        <span className="irrigation-kicker"><Sparkles size={15}/> خطة متعددة النباتات بتحليل موثّق</span>
        <h1>خطة ري <span>مبنية على AI</span></h1>
        <p>أدخل عوامل النبات والتربة والطقس ونظام الري، وأرفق صور التربة والنبتة؛ تعتمد كمية الري والفاصل على هذه البيانات مجتمعة.</p>
        <div className="irrigation-proof"><span><Droplets size={15}/> كمية لكل نبتة</span><span><Leaf size={15}/> مراجع زراعية</span></div>
      </div>
      <div className="irrigation-watermark"><img src="/watering-can.png" alt="إبريق ري"/></div>
    </section>
    <div className="irrigation-layout">
      <form className="irrigation-builder" onSubmit={addPlant}>
        <div className="irrigation-section-title"><span>01</span><div><h2>أضف نبتة إلى الخطة</h2><p>أضف النباتات التي تريدها، ثم حلّلها كلها دفعة واحدة.</p></div></div>
        <div className="irrigation-form-grid">
          <label>اسم النبات<input disabled={busy} value={plantName} onChange={(event) => setPlantName(event.target.value)} placeholder="اكتب اسم النبات أو الصنف" required /></label>
          <label>الدولة<input disabled={busy} value={country} onChange={(event) => setCountry(event.target.value)} placeholder="اكتب الدولة" required /></label>
          <label>المنطقة<input disabled={busy} value={region} onChange={(event) => setRegion(event.target.value)} placeholder="اختياري" /></label>
          <label>عمر النبتة / مرحلة النمو<input disabled={busy} value={stage} onChange={(event) => setStage(event.target.value)} placeholder="مثال: شتلة عمرها ٦ أشهر أو شجرة عمرها ٣ سنوات" required /></label>
        </div>
        <div className="irrigation-factors"><div><strong>العوامل التي تحدد كمية الري</strong><p>أدخل معلومات العامل لكل نبتة؛ لا تعتمد النتيجة على الصورة وحدها.</p></div><div className="irrigation-factor-grid">{factorFields.map(({ key, label, placeholder }) => <label key={key}>{label}<input disabled={busy} value={factorDraft[key]} onChange={(event) => setFactorDraft((current) => ({ ...current, [key]: event.target.value }))} placeholder={placeholder} required /></label>)}<label>رطوبة التربة الحالية (%)<input type="number" min="0" max="100" step="0.1" disabled={busy} value={factorDraft.soilMoisturePercent} onChange={(event) => setFactorDraft((current) => ({ ...current, soilMoisturePercent: event.target.value }))} placeholder="قياس ميداني من 0 إلى 100" required /></label></div><p className="irrigation-factor-note">تؤثر هذه العوامل في كمية الري: نوع النبات وصنفه، مكانه، عمره وحجمه، الشهر والطقس، رطوبة التربة، نوع التربة، حالته الصحية، مرحلة نموه، ونظام الري.</p></div>
        <div className="irrigation-uploads">
          <label className="irrigation-upload">
            {soilImage ? <img src={soilImage} alt="صورة التربة المختارة"/> : <span className="irrigation-upload-icon"><Upload size={20}/></span>}
            <strong>صورة التربة</strong><small>{imageLabel('soil', soilFileName)} · حتى 15MB قبل الضغط</small>
            <input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={changeImage('soil')}/>
            {soilImage && <button disabled={busy} type="button" aria-label="حذف صورة التربة" onClick={(event) => { event.preventDefault(); setSoilImage(''); setSoilFileName(''); setResult(null); }}><X size={14}/></button>}
          </label>
          <label className="irrigation-upload">
            {plantImage ? <img src={plantImage} alt="صورة النبتة المختارة"/> : <span className="irrigation-upload-icon"><Upload size={20}/></span>}
            <strong>صورة النبتة</strong><small>{imageLabel('plant', plantFileName)}</small>
            <input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={changeImage('plant')}/>
            {plantImage && <button disabled={busy} type="button" aria-label="حذف صورة النبتة" onClick={(event) => { event.preventDefault(); setPlantImage(''); setPlantFileName(''); setResult(null); }}><X size={14}/></button>}
          </label>
        </div>
        {imageError && <p className="irrigation-error" role="alert">{imageError}</p>}
        {error && <p className="irrigation-error" role="alert">{error}</p>}
        <button className="irrigation-add" type="submit" disabled={busy}><Leaf size={16}/>إضافة إلى خطة الري</button>
      </form>
      <aside className="irrigation-side">
        <div className="irrigation-side-icon"><img src="/drop.png" alt="قطرة ماء"/></div>
        <h3>كيف نحسب الكمية؟</h3>
        <p>تُقدّر الكمية والفاصل من عوامل النبات والتربة والطقس ونظام الري، مع قراءة صورة التربة وصورة النبتة معًا. كلما كانت المدخلات والصور أدق كانت النتيجة أدق.</p>
      </aside>
    </div>

    <section className="irrigation-results">
      <header><div><span className="irrigation-kicker">الخطوة 02</span><h2>النباتات المضافة <b>{drafts.length}</b></h2></div></header>
      {!drafts.length ? <div className="irrigation-empty"><Leaf size={26}/><strong>لم تضف نباتات بعد</strong><span>أضف كل نبات وصورة تربته قبل بدء التحليل.</span></div> : <>
          <div className="irrigation-table-wrap"><table className="irrigation-queue-table"><thead><tr><th>النبات / الصنف</th><th>العمر / مرحلة النمو</th><th>صور التحليل</th><th>إجراء</th></tr></thead><tbody>{drafts.map((item) => <tr key={item.id}><td><strong>{item.plantName}</strong><small>{item.country}{item.region ? ` · ${item.region}` : ''}</small></td><td>{item.stage}</td><td><div className="irrigation-queue-photos"><span><img src={item.soilImageDataUrl} alt="التربة"/> تربة</span>{item.plantImageDataUrl && <span><img src={item.plantImageDataUrl} alt="النبتة"/> نبتة</span>}</div></td><td><button className="irrigation-remove" type="button" disabled={busy} onClick={() => removePlant(item.id)} aria-label={`حذف ${item.plantName}`}><Trash2 size={15}/> حذف</button></td></tr>)}</tbody></table></div>
        <div className="irrigation-ai">
          <div><strong>الخطوة 03 · تحليل جميع النباتات</strong><p>AI يقدّم ملاحظات نوعية فقط؛ الأرقام تُحسب حتميًا من القياسات المدخلة لكل نبتة.</p></div>
          <button type="button" onClick={() => void analyze()} disabled={busy || !drafts.length}>{busy ? 'جارٍ تحليل الدفعة عبر AI…' : 'تحليل صور الري عبر AI'} <Sparkles size={15}/></button>
        </div>
      </>}
    </section>

    {result && <section className="irrigation-results irrigation-ai-results">
      <header><div><span className="irrigation-kicker">حساب من القياسات + ملاحظات AI نوعية</span><h2>نتيجة الري لكل نبتة</h2></div></header>
      <div className="irrigation-ai-note"><strong>{result.summaryAr}</strong></div>
      <div className="irrigation-cards">{result.plants.map((analysis) => {
        const plant = drafts.find((item) => item.id === analysis.id)!;
        return <article className="irrigation-entry" key={analysis.id}>
          <div className="irrigation-entry-photo">{plant.plantImageDataUrl ? <img src={plant.plantImageDataUrl} alt=""/> : <Leaf size={22}/>}</div>
          <div className="irrigation-entry-main"><div className="irrigation-entry-title"><div><h3>{plant.plantName}</h3><span>{plant.stage}{plant.region ? ` · ${plant.region}` : ''}</span></div></div>
            <div className="irrigation-metrics"><div><strong>{analysis.litersPerPlant} لتر</strong><span>الكمية المقترحة لكل نبتة</span></div><div><strong>كل {analysis.intervalDays} يوم</strong><span>الفاصل المقترح بين السقيات</span></div><div><strong>{plant.factors.soilMoisturePercent}%</strong><span>رطوبة التربة التي أدخلها العامل</span></div></div>
            <p className="irrigation-recommendation">{analysis.recommendationAr}</p>
            <ul className="irrigation-citations">{analysis.citations.map((citation) => <li key={citation.url}><a href={citation.url} target="_blank" rel="noreferrer">{citation.title}</a></li>)}</ul>
          </div>
        </article>;
      })}</div>
      <div className="irrigation-activate">
        <label>تاريخ أول سقاية<input type="date" min={localDateString(new Date())} value={firstWaterDate} onChange={(event) => setFirstWaterDate(event.target.value)} required /></label>
        <label>وقت التنبيه<input type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} required /></label>
        <button className="irrigation-activate-button" type="button" disabled={activating || !validBatchResult(result, drafts.map((item) => item.id))} onClick={() => void activatePlan()}>{activating ? 'جارٍ حفظ الخطة…' : 'اعتمد موعد أول سقاية وفعّل التذكيرات'} <Check size={16}/></button>
      </div>
      <p className="irrigation-reminder-note">الحسابات تعتمد على صحة القياسات المدخلة؛ راجعها ميدانيًا وتتغير بتغير الطقس والتربة. إذا أُغلق الموقع فلن يصل تنبيه خلفي؛ تبقى مواعيد الري محفوظة في ملفك.</p>
      {activationMessage && <div className="irrigation-notice" role="status">{activationMessage} {activePlan && <a href="/account">افتح ملفك الشخصي <ArrowLeft size={13}/></a>}</div>}
      {error && <div className="irrigation-error" role="alert">{error}</div>}
    </section>}
  <SubscriptionPaywall open={paywallOpen} onClose={() => setPaywallOpen(false)} feature="irrigation" />
  </main>;
}
