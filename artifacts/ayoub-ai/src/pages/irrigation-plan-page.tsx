import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Check, Droplets, Leaf, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { getCurrentAccount } from '@/lib/user-account';
import { getGuestId } from '@/lib/guest-identity';
import { getCurrentAccessToken } from '@/lib/supabase';
import { fetchAiEntitlements, type AiEntitlementStatus } from '@/lib/ai-entitlements';
import SubscriptionPaywall from '@/components/subscription-paywall';
import { getActiveIrrigationPlan, scheduleFirstWaterAt, setActiveIrrigationPlan, type IrrigationActivePlan, type IrrigationCitation } from '@/lib/irrigation-plan';
import './irrigation-plan-page.css';

const MAX_IMAGE_RAW_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_ENCODED_BYTES = 1_350_000;
const MAX_PLANTS_PER_PLAN = 6;
type ImageKind = 'soil' | 'plant';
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
};
type PlantAnalysis = {
  id: string;
  litersPerPlant: number;
  intervalDays: number;
  recommendationAr: string;
  citations: IrrigationCitation[];
};
type IrrigationResult = { summaryAr: string; plants: PlantAnalysis[] };
const allowedSources = new Set([
  'https://www.fao.org/4/t7202e/t7202e06.htm',
  'https://openknowledge.fao.org/bitstreams/e7d053e8-9c16-4ceb-80d5-990865b794c6/download',
  'https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/basics-of-irrigation-scheduling',
  'https://www.nrcs.usda.gov/sites/default/files/2022-11/texture-by-feel.pdf',
]);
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
    && typeof citation.url === 'string' && allowedSources.has(citation.url);
}
function validBatchResult(value: unknown, expectedIds: string[]): value is IrrigationResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as Partial<IrrigationResult>;
  if (typeof result.summaryAr !== 'string' || result.summaryAr.trim().length < 8 || !Array.isArray(result.plants) || result.plants.length !== expectedIds.length) return false;
  const ids = new Set<string>();
  for (const entry of result.plants) {
    if (!entry || typeof entry !== 'object') return false;
    const plant = entry as Partial<PlantAnalysis>;
    if (typeof plant.id !== 'string' || !expectedIds.includes(plant.id) || ids.has(plant.id)) return false;
    if (typeof plant.litersPerPlant !== 'number' || !Number.isFinite(plant.litersPerPlant) || plant.litersPerPlant <= 0 || plant.litersPerPlant > 5000) return false;
    if (typeof plant.intervalDays !== 'number' || !Number.isInteger(plant.intervalDays) || plant.intervalDays < 1 || plant.intervalDays > 90) return false;
    if (typeof plant.recommendationAr !== 'string' || plant.recommendationAr.trim().length < 3) return false;
    if (!Array.isArray(plant.citations) || plant.citations.length < 1 || plant.citations.length > 4 || !plant.citations.every(validCitation)) return false;
    ids.add(plant.id);
  }
  return ids.size === expectedIds.length;
}
function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `plant-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function defaultStartDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localDateString(date);
}
function imageLabel(kind: ImageKind, fileName: string) {
  return kind === 'soil' ? (fileName || 'مطلوبة للتحليل · JPG أو PNG أو WebP') : (fileName || 'اختيارية · ملاحظة حالة النبات');
}
function errorText(code: string) {
  if (code === 'SUBSCRIPTION_REQUIRED' || code === '402') return 'تحليل AI لخطة الري يتطلب الاشتراك.';
  if (code === 'AI_NOT_CONFIGURED' || code === 'AI_VISION_UNAVAILABLE') return 'تحليل الصور غير متاح حاليًا في تكامل AI المرتبط. لن نعرض خطة تخمينية.';
  if (code === 'INVALID_AI_RESPONSE') return 'لم تصل نتيجة موثقة وصالحة لكل النباتات؛ لم يتم إنشاء خطة أو جدول.';
  return 'تعذر الحصول على تحليل زراعي موثّق لكل النباتات. لم يتم إنشاء خطة أو جدول ري.';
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
  const [startDate, setStartDate] = useState(defaultStartDate);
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
    if (!plantName.trim()) { setError('اكتب نوع النبات قبل إضافته.'); return; }
    if (!country.trim()) { setError('اكتب الدولة حتى يكون التحليل مرتبطًا بالموقع.'); return; }
    if (!stage.trim()) { setError('اكتب مرحلة نمو النبات قبل إضافته.'); return; }
    if (!soilImage) { setError('ارفع صورة التربة لهذا النبات أولًا.'); return; }
    if (drafts.length >= MAX_PLANTS_PER_PLAN) { setError(`الحد الأقصى ${MAX_PLANTS_PER_PLAN} نباتات في الخطة الواحدة.`); return; }
    const item: DraftPlant = {
      id: makeId(), plantName: plantName.trim(), country: country.trim(), region: region.trim(), stage: stage.trim(),
      soilImageDataUrl: soilImage, ...(plantImage ? { plantImageDataUrl: plantImage } : {}),
      soilFileName, plantFileName,
    };
    setDrafts((current) => [...current, item]);
    setPlantName('');
    setSoilImage(''); setSoilFileName('');
    setPlantImage(''); setPlantFileName('');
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
          message: `حلل خطة الري الموثقة لعدد ${drafts.length} نباتات حسب الدولة والمنطقة ومرحلة النمو المدخلة. أعد نتيجة مستقلة لكل معرّف مرفق.`,
          irrigationPlants: drafts.map(({ id, plantName: name, country: countryName, region: area, stage: growthStage, soilImageDataUrl, plantImageDataUrl }) => ({
            id, plantName: name, country: countryName, region: area, stage: growthStage, soilImageDataUrl,
            ...(plantImageDataUrl ? { plantImageDataUrl } : {}),
          })),
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string; result?: unknown } | null;
      if (response.status === 402) { setPaywallOpen(true); void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined); return; }
      if (!response.ok) throw new Error(payload?.error || 'AI_UNAVAILABLE');
      void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined);
      if (!validBatchResult(payload?.result, drafts.map((item) => item.id))) throw new Error('INVALID_AI_RESPONSE');
      setResult(payload.result);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : '';
      setError(errorText(code));
    } finally { setBusy(false); }
  };
  const activatePlan = async () => {
    if (!result || drafts.length !== result.plants.length) return;
    const firstWaterAt = scheduleFirstWaterAt(startDate, reminderTime);
    if (!firstWaterAt || new Date(firstWaterAt).getTime() <= Date.now()) {
      setError('اختار تاريخ ووقت أول سقاية بالمستقبل، وتأكد أن الوقت لم يمر اليوم.');
      return;
    }
    setActivating(true); setError(''); setActivationMessage('');
    let notificationPermission: NotificationPermission | 'unsupported' = 'unsupported';
    try {
      if ('Notification' in window) {
        notificationPermission = Notification.permission;
        if (notificationPermission === 'default') notificationPermission = await Notification.requestPermission();
      }
    } catch { notificationPermission = 'denied'; }
    const now = new Date();
    const plan: IrrigationActivePlan = {
      id: makeId(), summaryAr: result.summaryAr, activatedAt: now.toISOString(), firstWaterAt, reminderTime,
      notificationsEnabled: notificationPermission === 'granted',
      plants: drafts.map((draft) => {
        const analysis = result.plants.find((item) => item.id === draft.id)!;
        return {
          id: draft.id, plantName: draft.plantName, country: draft.country, region: draft.region, stage: draft.stage,
          litersPerPlant: analysis.litersPerPlant, intervalDays: analysis.intervalDays,
          recommendationAr: analysis.recommendationAr, citations: analysis.citations,
          nextWaterAt: firstWaterAt,
          lastNotifiedFor: null, lastWateredAt: null,
        };
      }),
    };
    try {
      setActiveIrrigationPlan(plan);
      setActivePlan(plan);
      setActivationMessage(notificationPermission === 'granted'
        ? 'تم تفعيل الخطة وحفظها في ملفك. ستصلك تنبيهات المتصفح عندما يكون الموقع مفتوحًا.'
        : 'تم تفعيل الخطة وحفظها في ملفك. المواعيد ظاهرة في الملف؛ لم تُفعّل إشعارات المتصفح.');
    } catch {
      setError('تعذر حفظ الخطة في ملفك؛ لم يتم تأكيد تفعيلها.');
    } finally { setActivating(false); }
  };

  return <main className="irrigation-new" dir="rtl">
    <section className="irrigation-hero">
      <div className="irrigation-hero-copy">
        <span className="irrigation-kicker"><Sparkles size={15}/> خطة متعددة النباتات بتحليل موثّق</span>
        <h1>خطة ري <span>مبنية على AI</span></h1>
        <p>أضف نباتاتك أولًا، ثم حلّل الدفعة عبر AI. لا ننشئ كميات أو مواعيد محلية أو بديلة.</p>
        <div className="irrigation-proof"><span><Droplets size={15}/> كمية لكل نبتة</span><span><Leaf size={15}/> مراجع زراعية</span></div>
      </div>
      <div className="irrigation-watermark"><img src="/watering-can.png" alt="إبريق ري"/></div>
    </section>
    <div className="irrigation-layout">
      <form className="irrigation-builder" onSubmit={addPlant}>
        <div className="irrigation-section-title"><span>01</span><div><h2>أضف نبتة إلى الخطة</h2><p>إضافة النبتة لا تستدعي AI؛ حلّل المجموعة بعد تجهيزها.</p></div></div>
        <div className="irrigation-form-grid">
          <label>نوع النبات<input disabled={busy} value={plantName} onChange={(event) => setPlantName(event.target.value)} placeholder="اكتب نوع النبات أو الصنف" required /></label>
          <label>الدولة<input disabled={busy} value={country} onChange={(event) => setCountry(event.target.value)} placeholder="اكتب الدولة" required /></label>
          <label>المنطقة<input disabled={busy} value={region} onChange={(event) => setRegion(event.target.value)} placeholder="اختياري" /></label>
          <label>مرحلة النمو<input disabled={busy} value={stage} onChange={(event) => setStage(event.target.value)} placeholder="مثال: شجرة مثمرة بعمر ٣ سنوات" required /></label>
        </div>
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
        <button className="irrigation-add" type="submit" disabled={busy || drafts.length >= MAX_PLANTS_PER_PLAN}><Leaf size={16}/>{drafts.length >= MAX_PLANTS_PER_PLAN ? 'اكتمل الحد الأقصى' : 'إضافة إلى خطة الري'}</button>
      </form>
      <aside className="irrigation-side">
        <div className="irrigation-side-icon"><img src="/drop.png" alt="قطرة ماء"/></div>
        <h3>كيف نحسب الكمية؟</h3>
        <p>يعتمد تحديد الري على بيانات النبات والطقس والماء والتربة؛ لا تُعرض كمية أو مواعيد إلا إذا دعمها تحليل AI بمصدر موثوق.</p>
      </aside>
    </div>

    <section className="irrigation-results">
      <header><div><span className="irrigation-kicker">الخطوة 02</span><h2>النباتات المضافة <b>{drafts.length}/{MAX_PLANTS_PER_PLAN}</b></h2></div></header>
      {!drafts.length ? <div className="irrigation-empty"><Leaf size={26}/><strong>لم تضف نباتات بعد</strong><span>أضف كل نبات وصورة تربته قبل بدء التحليل.</span></div> : <>
          <div className="irrigation-table-wrap"><table className="irrigation-queue-table"><thead><tr><th>النبات / الصنف</th><th>مرحلة النمو</th><th>صور التحليل</th><th>إجراء</th></tr></thead><tbody>{drafts.map((item) => <tr key={item.id}><td><strong>{item.plantName}</strong><small>{item.country}{item.region ? ` · ${item.region}` : ''}</small></td><td>{item.stage}</td><td><div className="irrigation-queue-photos"><span><img src={item.soilImageDataUrl} alt="التربة"/> تربة</span>{item.plantImageDataUrl && <span><img src={item.plantImageDataUrl} alt="النبتة"/> نبتة</span>}</div></td><td><button className="irrigation-remove" type="button" disabled={busy} onClick={() => removePlant(item.id)} aria-label={`حذف ${item.plantName}`}><Trash2 size={15}/> حذف</button></td></tr>)}</tbody></table></div>
        <div className="irrigation-ai">
          <div><strong>الخطوة 03 · تحليل جميع النباتات</strong><p>يُعرض التحليل فقط إذا أعاد AI نتيجة صالحة موثقة لكل عنصر في الدفعة.</p></div>
          <button type="button" onClick={() => void analyze()} disabled={busy || !drafts.length}>{busy ? 'جارٍ تحليل الدفعة عبر AI…' : 'تحليل صور الري عبر AI'} <Sparkles size={15}/></button>
        </div>
      </>}
    </section>

    {result && <section className="irrigation-results irrigation-ai-results">
      <header><div><span className="irrigation-kicker">نتيجة موثّقة من AI</span><h2>كمية الري وموعده لكل نبتة</h2></div></header>
      <div className="irrigation-ai-note"><strong>{result.summaryAr}</strong></div>
      <div className="irrigation-cards">{result.plants.map((analysis) => {
        const plant = drafts.find((item) => item.id === analysis.id)!;
        return <article className="irrigation-entry" key={analysis.id}>
          <div className="irrigation-entry-photo">{plant.plantImageDataUrl ? <img src={plant.plantImageDataUrl} alt=""/> : <Leaf size={22}/>}</div>
          <div className="irrigation-entry-main"><div className="irrigation-entry-title"><div><h3>{plant.plantName}</h3><span>{plant.stage}{plant.region ? ` · ${plant.region}` : ''}</span></div></div>
            <div className="irrigation-metrics"><div><strong>{analysis.litersPerPlant} لتر</strong><span>لكل نبتة في السقية</span></div><div><strong>كل {analysis.intervalDays} يوم</strong><span>فاصل الري الذي أوصى به AI</span></div></div>
            <p className="irrigation-recommendation">{analysis.recommendationAr}</p>
            <ul className="irrigation-citations">{analysis.citations.map((citation) => <li key={citation.url}><a href={citation.url} target="_blank" rel="noreferrer">{citation.title}</a></li>)}</ul>
          </div>
        </article>;
      })}</div>
      <div className="irrigation-activate">
        <label>تاريخ أول سقاية<input type="date" min={localDateString(new Date())} value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
        <label>وقت التنبيه اليومي<input type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} /></label>
        <button className="irrigation-activate-button" type="button" disabled={activating} onClick={() => void activatePlan()}>{activating ? 'جارٍ تفعيل الخطة…' : 'تفعيل خطة الري'} <Check size={16}/></button>
      </div>
      <p className="irrigation-reminder-note">إشعارات المتصفح تعمل عند فتح الموقع ومنح الإذن فقط. إذا أُغلق الموقع فلن يصل تنبيه خلفي؛ تبقى مواعيد الري محفوظة في ملفك.</p>
      {activationMessage && <div className="irrigation-notice" role="status">{activationMessage} {activePlan && <a href="/account">افتح ملفك الشخصي <ArrowLeft size={13}/></a>}</div>}
      {error && <div className="irrigation-error" role="alert">{error}</div>}
    </section>}
  <SubscriptionPaywall open={paywallOpen} onClose={() => setPaywallOpen(false)} feature="irrigation" />
  </main>;
}
