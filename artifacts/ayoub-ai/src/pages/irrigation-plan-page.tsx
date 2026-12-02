import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Droplets, Leaf, Sparkles, Upload, X } from 'lucide-react';
import { getCurrentAccount } from '@/lib/user-account';
import { useLocation } from 'wouter';
import './irrigation-plan-page.css';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const growthStages = ['شتلة جديدة', 'نمو صغير', 'شجرة ناضجة'];
type ImageKind = 'soil' | 'plant';
type Citation = { title: string; url: string };
type IrrigationResult = { summaryAr: string; recommendationsAr: string[]; citations: Citation[] };
const allowedSources = new Set([
  'https://www.fao.org/4/t7202e/t7202e06.htm',
  'https://openknowledge.fao.org/bitstreams/e7d053e8-9c16-4ceb-80d5-990865b794c6/download',
  'https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/basics-of-irrigation-scheduling',
  'https://www.nrcs.usda.gov/sites/default/files/2022-11/texture-by-feel.pdf',
]);
function readImage(file: File): Promise<string> {
  if (!file.type.match(/^image\/(jpeg|png|webp)$/)) return Promise.reject(new Error('استخدم صورة بصيغة JPG أو PNG أو WebP.'));
  if (file.size > MAX_IMAGE_BYTES) return Promise.reject(new Error('يجب ألا يتجاوز حجم الصورة 5 ميغابايت.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('تعذرت قراءة الصورة.'));
    reader.readAsDataURL(file);
  });
}
function isValidResult(value: unknown): value is IrrigationResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as Partial<IrrigationResult>;
  return typeof result.summaryAr === 'string'
    && result.summaryAr.trim().length > 8
    && Array.isArray(result.recommendationsAr)
    && result.recommendationsAr.length > 0
    && result.recommendationsAr.every((item) => typeof item === 'string' && item.trim())
    && Array.isArray(result.citations)
    && result.citations.length > 0
    && result.citations.every((citation) => citation && typeof citation.title === 'string' && typeof citation.url === 'string' && allowedSources.has(citation.url));
}
export default function IrrigationPlanPage() {
  const account = getCurrentAccount();
  const [, setLocation] = useLocation();
  const [plant, setPlant] = useState('');
  const [region, setRegion] = useState('');
  const [stage, setStage] = useState(growthStages[1]);
  const [soilImage, setSoilImage] = useState('');
  const [soilFileName, setSoilFileName] = useState('');
  const [plantImage, setPlantImage] = useState('');
  const [plantFileName, setPlantFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<IrrigationResult | null>(null);
  const [imageError, setImageError] = useState('');

  const changeImage = (kind: ImageKind) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void readImage(file).then((image) => {
      if (kind === 'soil') {
        setSoilImage(image);
        setSoilFileName(file.name);
      } else {
        setPlantImage(image);
        setPlantFileName(file.name);
      }
      setImageError('');
      setResult(null);
      setError('');
    }).catch((reason: unknown) => setImageError(reason instanceof Error ? reason.message : 'تعذر تحميل الصورة.'));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setResult(null);
    if (!plant.trim() || !soilImage) { setError('أدخل نوع النبات وارفع صورة التربة أولاً.'); return; }
    if (!account) { setLocation('/sign-in?next=/irrigation-plan'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/agriculture-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: account.id,
          context: 'irrigation-plan',
          message: `حلل خطة الري للنبات: ${plant.trim()}; المنطقة: ${region.trim() || 'غير محددة'}; مرحلة النمو: ${stage}`,
          soilImageDataUrl: soilImage,
          ...(plantImage ? { plantImageDataUrl: plantImage } : {}),
        }),
      });
      const payload = await response.json().catch(() => null) as { error?: string; result?: unknown } | null;
      if (!response.ok) throw new Error(payload?.error || 'AI_UNAVAILABLE');
      if (!isValidResult(payload?.result)) throw new Error('INVALID_AI_RESPONSE');
      setResult(payload.result);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : '';
      setError(code === 'SUBSCRIPTION_REQUIRED' || code === '402'
        ? 'تحليل AI لخطة الري غير متاح قبل تفعيل الاشتراك.'
        : code === 'AI_NOT_CONFIGURED' || code === 'AI_VISION_UNAVAILABLE'
          ? 'تحليل الصور غير متاح حاليًا في تكامل AI المرتبط. لن نعرض خطة تخمينية.'
          : 'تعذر الحصول على تحليل زراعي موثّق الآن. لم يتم إنشاء خطة أو جدول ري.');
    } finally {
      setBusy(false);
    }
  };

  return <main className="irrigation-new" dir="rtl">
    <section className="irrigation-hero">
      <div className="irrigation-hero-copy">
        <span className="irrigation-kicker"><Sparkles size={15}/> تحليل زراعي موثّق</span>
        <h1>خطة ري <span>مبنية على AI</span></h1>
        <p>أدخل بيانات النبات وارفع صورة التربة. لا ننشئ تقديرات أو جداول محلية؛ تظهر النتيجة فقط عند توافر تحليل موثّق.</p>
        <div className="irrigation-proof"><span><Droplets size={15}/> لا نتائج تخمينية</span><span><Leaf size={15}/> مراجع زراعية</span></div>
      </div>
      <div className="irrigation-watermark"><img src="/watering-can.png" alt="إبريق ري"/></div>
    </section>
    <div className="irrigation-layout">
      <form className="irrigation-builder" onSubmit={submit}>
        <div className="irrigation-section-title"><span>01</span><div><h2>بيانات التحليل</h2><p>المعلومات تساعد AI على وضع السياق فقط.</p></div></div>
        <div className="irrigation-form-grid">
          <label>نوع النبات<input value={plant} onChange={(e) => { setPlant(e.target.value); setResult(null); }} placeholder="اكتب نوع النبات" required /></label>
          <label>المنطقة<input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="اختياري" /></label>
          <label>مرحلة النمو<select value={stage} onChange={(e) => { setStage(e.target.value); setResult(null); }}>{growthStages.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        </div>
        <div className="irrigation-uploads">
          <label className="irrigation-upload">
            {soilImage ? <img src={soilImage} alt="صورة التربة المختارة"/> : <span className="irrigation-upload-icon"><Upload size={20}/></span>}
            <strong>صورة التربة</strong><small>{soilFileName || 'مطلوبة للتحليل · JPG أو PNG أو WebP · حتى 5MB'}</small>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={changeImage('soil')}/>
            {soilImage && <button type="button" aria-label="حذف صورة التربة" onClick={(event) => { event.preventDefault(); setSoilImage(''); setSoilFileName(''); setResult(null); }}><X size={14}/></button>}
          </label>
          <label className="irrigation-upload">
            {plantImage ? <img src={plantImage} alt="صورة النبتة المختارة"/> : <span className="irrigation-upload-icon"><Upload size={20}/></span>}
            <strong>صورة النبتة</strong><small>{plantFileName || 'اختيارية · تساعد AI على فهم حالة النبات'}</small>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={changeImage('plant')}/>
            {plantImage && <button type="button" aria-label="حذف صورة النبتة" onClick={(event) => { event.preventDefault(); setPlantImage(''); setPlantFileName(''); setResult(null); }}><X size={14}/></button>}
          </label>
        </div>
        {imageError && <p className="irrigation-error" role="alert">{imageError}</p>}
        <button className="irrigation-add" type="submit" disabled={busy}>{busy ? 'جارٍ طلب التحليل…' : 'حلّل عبر AI'}</button>
      </form>
      <aside className="irrigation-side">
        <div className="irrigation-side-icon"><img src="/drop.png" alt="قطرة ماء"/></div>
        <h3>كيف نحسب الكمية؟</h3>
        <p>يعتمد تحديد الري على بيانات النبات والطقس والماء والتربة؛ لا تُعرض كمية أو مواعيد إلا إذا دعمها تحليل AI بمصدر موثوق.</p>
        <div className="irrigation-caveat">الصورة وحدها لا تحدد حموضة التربة أو ملوحتها أو خصوبتها. وتقييم القوام بطريقة USDA يتطلب التعامل باللمس مع عينة التربة.</div>
      </aside>
    </div>
    {error && <div className="irrigation-error" role="alert">{error}</div>}
    <section className="irrigation-results">
      <header><div><span className="irrigation-kicker">النتيجة</span><h2>تحليل خطة الري</h2></div></header>
      {!result ? <div className="irrigation-empty"><Leaf size={26}/><strong>لا توجد خطة ري معروضة</strong><span>لن تظهر نتيجة قبل توفر استجابة AI صالحة ومسنَدة بالمراجع.</span></div> : <>
        <div className="irrigation-ai-note"><strong>{result.summaryAr}</strong><ul>{result.recommendationsAr.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
        <h3>المصادر</h3><ul className="irrigation-citations">{result.citations.map((citation) => <li key={citation.url}><a href={citation.url} target="_blank" rel="noreferrer">{citation.title}</a></li>)}</ul>
      </>}
    </section>
  </main>;
}
