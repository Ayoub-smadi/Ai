import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BrainCircuit, FileDown, ImagePlus, LoaderCircle, MapPinned, Ruler, Sparkles, WandSparkles, X } from 'lucide-react';
import { Link } from 'wouter';
import { getCurrentAccount } from '@/lib/user-account';
import { getGuestId } from '@/lib/guest-identity';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-editor-unified.css';

type Point = { x: number; y: number };
type AiOperation = {
  type: string;
  [key: string]: unknown;
};
type AiResult = { reply?: string; operations?: AiOperation[]; imageUrl?: string; imageGenerationFailed?: boolean };
type ReferenceImage = { dataUrl: string; previewUrl: string; name: string };

async function prepareReferenceImage(file: File): Promise<ReferenceImage> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('ارفع صورة بصيغة JPG أو PNG أو WebP.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('حجم الصورة أكبر من 20 ميغابايت. اختر صورة أصغر.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('تعذر قراءة الصورة. جرّب ملف JPG أو PNG أو WebP آخر.');
  }

  try {
    const maxSide = 1536;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('تعذر تجهيز الصورة.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84));
    if (!blob) throw new Error('تعذر ضغط الصورة.');

    if (blob.size > 5_500_000) {
      const smallerCanvas = document.createElement('canvas');
      const smallerScale = Math.min(1, 1280 / Math.max(canvas.width, canvas.height));
      smallerCanvas.width = Math.max(1, Math.round(canvas.width * smallerScale));
      smallerCanvas.height = Math.max(1, Math.round(canvas.height * smallerScale));
      const smallerContext = smallerCanvas.getContext('2d');
      if (!smallerContext) throw new Error('تعذر تجهيز الصورة.');
      smallerContext.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      blob = await new Promise<Blob | null>((resolve) => smallerCanvas.toBlob(resolve, 'image/jpeg', 0.76));
      if (!blob) throw new Error('تعذر ضغط الصورة.');
    }
    if (blob.size > 6_500_000) throw new Error('الصورة ما زالت كبيرة بعد الضغط. اختر صورة أصغر.');

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('تعذر قراءة الصورة.'));
      reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
      reader.readAsDataURL(blob);
    });
    return { dataUrl, previewUrl: URL.createObjectURL(blob), name: file.name };
  } finally {
    bitmap.close();
  }
}

function errorMessage(value: unknown): string {
  if (value && typeof value === 'object' && 'error' in value && typeof value.error === 'string') {
    const code = value.error;
    if (code === 'AI_NOT_CONFIGURED') return 'المساعد ينتظر تفعيل خدمة AI على خادم الموقع.';
    if (code === 'ACCOUNT_REQUIRED') return 'تعذر إنشاء هوية جلسة التحليل. أعد تحميل الصفحة وحاول مرة أخرى.';
    if (code === 'SUBSCRIPTION_REQUIRED') return 'انتهت المحاولات المجانية للمساعد. فعّل الاشتراك للمتابعة.';
    if (code === 'RATE_LIMITED') return 'تم الوصول إلى حد الطلبات المؤقت. انتظر قليلًا ثم أعد المحاولة.';
    if (code === 'INVALID_REQUEST') return 'اكتب طلبًا واضحًا عن تصميم الحديقة أو المساحة الخارجية.';
  }
  return 'تعذر تشغيل مساعد الاندسكيب الآن. حاول مرة أخرى.';
}

function number(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function points(value: unknown): Point[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((point) => {
    if (!point || typeof point !== 'object') return [];
    const candidate = point as Record<string, unknown>;
    return [{ x: number(candidate.x), y: number(candidate.y) }];
  });
}

function operationLabel(operation: AiOperation): string {
  if (operation.type === 'add_plant') return `${String(operation.plantName || 'نبات')} × ${number(operation.quantity, 1)}`;
  if (operation.type === 'add_element') return String(operation.elementName || 'عنصر تنسيق');
  if (operation.type === 'add_rectangle') return ({ lawn: 'عشب', path: 'ممر', paving: 'تبليط', seating: 'جلسة', water: 'ماء', planter: 'حوض زراعة', building: 'مبنى', entrance: 'مدخل', parking: 'موقف' } as Record<string, string>)[String(operation.tool)] || 'مساحة مخططة';
  if (operation.type === 'add_stroke') return String(operation.tool) === 'path' ? 'ممر' : 'حدود الموقع';
  return String(operation.type || 'عنصر');
}

function PlanOperation({ operation, index }: { operation: AiOperation; index: number }) {
  const x = number(operation.x);
  const y = number(operation.y);
  const width = number(operation.width, 10);
  const height = number(operation.height, 10);
  const rotation = number(operation.rotation);
  const label = operationLabel(operation);

  if (operation.type === 'add_plant') {
    const plantPoints = points(operation.positions);
    return <g key={`${operation.type}-${index}`} aria-label={label}>
      {plantPoints.map((point, pointIndex) => <g key={pointIndex} transform={`translate(${point.x} ${point.y})`}>
        <circle r="2.3" className="landscape-plan-plant" />
        <circle r="4.4" className="landscape-plan-plant-ring" />
      </g>)}
    </g>;
  }

  if (operation.type === 'place_item') {
    return <g key={`${operation.type}-${index}`} aria-label={label}>
      {points(operation.positions).map((point, pointIndex) => <g key={pointIndex} transform={`translate(${point.x} ${point.y})`}>
        <rect x="-4" y="-2.7" width="8" height="5.4" rx="1.5" className="landscape-plan-item" />
        <text y="0.8" textAnchor="middle" className="landscape-plan-small-label">{String(operation.itemId).slice(0, 8)}</text>
      </g>)}
    </g>;
  }

  if (operation.type === 'add_stroke') {
    const strokePoints = points(operation.points);
    return <polyline key={`${operation.type}-${index}`} points={strokePoints.map((point) => `${point.x},${point.y}`).join(' ')} className={`landscape-plan-stroke ${operation.tool === 'path' ? 'is-path' : 'is-boundary'}`} style={{ strokeWidth: number(operation.strokeWidth, 3) / 2 }} aria-label={label} />;
  }

  if (operation.type === 'add_text') {
    return <text key={`${operation.type}-${index}`} x={x} y={y} fontSize={number(operation.fontSize, 16) / 4} className="landscape-plan-text" aria-label={String(operation.text)}>{String(operation.text || '')}</text>;
  }

  if (operation.type === 'add_element') {
    return <g key={`${operation.type}-${index}`} transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`} aria-label={label}>
      <rect x={x} y={y} width={width} height={height} rx="2" className={`landscape-plan-element kind-${String(operation.elementKind || 'other')}`} />
      <text x={x + width / 2} y={y + height / 2 + 1.4} textAnchor="middle" className="landscape-plan-label">{label}</text>
    </g>;
  }

  if (operation.type === 'add_rectangle') {
    return <g key={`${operation.type}-${index}`} transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`} aria-label={label}>
      <rect x={x} y={y} width={width} height={height} rx="1.5" className={`landscape-plan-rectangle tool-${String(operation.tool || 'other')}`} />
      {width > 12 && height > 7 && <text x={x + width / 2} y={y + height / 2 + 1.2} textAnchor="middle" className="landscape-plan-label">{label}</text>}
    </g>;
  }

  return null;
}

function LandscapePlan({ operations }: { operations: AiOperation[] }) {
  const visibleOperations = operations.filter((operation) => !['remove_item', 'remove_drawing', 'delete_text', 'clear_layout', 'edit_text'].includes(operation.type));
  return <div className="landscape-plan-wrap">
    <div className="landscape-plan-heading"><div><span className="landscape-ai-eyebrow">IMPLEMENTATION PLAN</span><strong>مخطط لاندسكيب قابل للتنفيذ</strong></div><span className="landscape-plan-scale"><Ruler size={14} /> توزيع نسبي للموقع</span></div>
    <div className="landscape-plan-board">
      <svg viewBox="0 0 100 100" role="img" aria-label="مخطط لاندسكيب مرئي">
        <defs><pattern id="landscape-plan-grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M 5 0 L 0 0 0 5" fill="none" className="landscape-plan-grid-line" /></pattern></defs>
        <rect x="0" y="0" width="100" height="100" rx="2" className="landscape-plan-ground" />
        <rect x="0" y="0" width="100" height="100" rx="2" fill="url(#landscape-plan-grid)" />
        <rect x="1.5" y="1.5" width="97" height="97" rx="1.5" className="landscape-plan-boundary" />
        {visibleOperations.map((operation, index) => <PlanOperation key={index} operation={operation} index={index} />)}
        <text x="94" y="8" className="landscape-plan-north">N</text><path d="M94 10 L94 16" className="landscape-plan-north-arrow" />
      </svg>
      {!visibleOperations.length && <div className="landscape-plan-empty"><MapPinned size={30} /><span>سيظهر توزيع العناصر هنا بعد إنشاء المخطط</span></div>}
    </div>
    <div className="landscape-plan-legend"><span><i className="legend-lawn" />عشب</span><span><i className="legend-path" />ممر</span><span><i className="legend-seating" />جلسة</span><span><i className="legend-plant" />نباتات</span><span><i className="legend-light" />إضاءة</span></div>
  </div>;
}

export default function LandscapeEditorPage() {
  const [request, setRequest] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [operations, setOperations] = useState<AiOperation[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [imageGenerationFailed, setImageGenerationFailed] = useState(false);
  const [referenceImage, setReferenceImage] = useState<ReferenceImage | null>(null);
  const [preparingImage, setPreparingImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState('');
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const account = getCurrentAccount();
  const guestId = getGuestId();

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/landscape-ai/status', { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ configured?: boolean }> : Promise.reject(new Error('status')))
      .then((data) => setAiReady(data.configured === true))
      .catch((statusError: unknown) => {
        if (statusError instanceof DOMException && statusError.name === 'AbortError') return;
        setAiReady(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => () => {
    if (referenceImage?.previewUrl) URL.revokeObjectURL(referenceImage.previewUrl);
  }, [referenceImage]);

  const handleReferenceImage = async (file?: File) => {
    if (!file) return;
    setPreparingImage(true);
    setError('');
    setImageUrl(''); setAssistantReply(''); setOperations([]); setImageGenerationFailed(false);
    try {
      setReferenceImage(await prepareReferenceImage(file));
    } catch (imageError) {
      setError(imageError instanceof Error ? imageError.message : 'تعذر تجهيز الصورة.');
    } finally {
      setPreparingImage(false);
    }
  };

  const generatePlan = async () => {
    const message = request.trim();
    if (!message || busy) return;
    setBusy(true); setError(''); setAssistantReply(''); setOperations([]); setImageUrl(''); setImageGenerationFailed(false);
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch('/api/landscape-ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({ ...(account ? { accountId: account.id } : { guestId }), message, ...(referenceImage ? { siteImage: referenceImage.dataUrl } : {}), history: [], plan: { items: [], availablePlants: [], drawings: [], textNotes: [] } }),
      });
      const data = await response.json().catch(() => null) as AiResult | { error?: string } | null;
      if (!response.ok) throw new Error(errorMessage(data));
      const result = data as AiResult;
      if (!result.reply?.trim()) throw new Error('وصل رد فارغ من المساعد.');
      setAiReady(true); setAssistantReply(result.reply.trim()); setOperations(Array.isArray(result.operations) ? result.operations : []); setImageUrl(result.imageUrl || ''); setImageGenerationFailed(result.imageGenerationFailed === true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تشغيل مساعد الاندسكيب الآن.');
    } finally { setBusy(false); }
  };

  const downloadPdf = async () => {
    if (!pdfRef.current || !assistantReply || pdfBusy) return;
    setPdfBusy(true); setError('');
    try {
      await document.fonts?.ready;
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(pdfRef.current, { scale: 2, backgroundColor: '#fff', logging: false });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth(); const pageHeight = pdf.internal.pageSize.getHeight(); const margin = 10; const width = pageWidth - margin * 2; const height = Math.min(pageHeight - margin * 2, (canvas.height * width) / canvas.width);
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', margin, margin, width, height); pdf.setProperties({ title: 'مخطط مساعد الاندسكيب الذكي', subject: 'مخطط تنفيذي لتنسيق مساحة خارجية' }); pdf.save('مخطط-الاندسكيب-التنفيذي.pdf');
    } catch { setError('تعذر إنشاء ملف PDF. أعد المحاولة.'); } finally { setPdfBusy(false); }
  };

  return <main className="landscape-ai-page" dir="rtl">
    <header className="landscape-ai-header"><div className="landscape-ai-header-copy"><Link href="/" className="landscape-ai-back"><ArrowRight size={16} />العودة للموقع</Link><div className="landscape-ai-eyebrow">QADRI AI / LANDSCAPE</div><h1>حوّل فكرتك إلى لاندسكيب حقيقي</h1><p>أرفق صورة أرضك واكتب التعديلات التي تريدها؛ سيحاول AI تطبيقها على المشهد نفسه مع مخطط بصري للمراجعة قبل التنفيذ.</p></div><div className={`landscape-ai-status ${aiReady ? 'is-ready' : ''}`}><span />{aiReady === null ? 'جارٍ التحقق من AI' : aiReady ? 'المساعد متصل' : 'المساعد بانتظار التفعيل'}</div></header>
    <section className="landscape-ai-builder" aria-label="صورة الأرض ووصف تصميم الاندسكيب"><section className="landscape-ai-brief" aria-label="طلب المستخدم للمساعد"><div className="landscape-ai-brief-top"><span className="landscape-ai-avatar"><BrainCircuit size={21} /></span><div><span className="landscape-ai-eyebrow">SMART LANDSCAPE ASSISTANT</span><h2>مهمتك</h2></div><Sparkles size={19} className="landscape-ai-sparkle" /></div><p className="landscape-ai-brief-note">اختر صورة للمكان واكتب كيف تريد تجديد الحديقة. سيحاول AI تطبيق طلبك على المشهد نفسه.</p><div className="landscape-design-mode"><Sparkles size={14} /><span>تجديد الحديقة</span></div><textarea value={request} onChange={(event) => setRequest(event.target.value)} maxLength={4000} rows={9} placeholder="أضف رغبتك… مثال: أضف 20 شجرة ليمون موزعة على صفوف مع شبكة ري بالتنقيط" /><button type="button" className="landscape-reference-attach" onClick={() => document.getElementById('landscape-reference-image')?.click()} disabled={busy || preparingImage}><ImagePlus size={16} />{referenceImage ? 'تغيير صورة المكان' : 'إرفاق صورة المكان'}</button><div className="landscape-ai-actions"><button type="button" className="landscape-ai-generate" onClick={() => void generatePlan()} disabled={!request.trim() || busy || preparingImage}>{busy ? <LoaderCircle size={17} className="landscape-ai-spin" /> : <WandSparkles size={17} />}{busy ? 'جارٍ تجديد المشهد…' : 'تطبيق التصميم'}</button><span>{aiReady ? 'التصميم المولد تصور تقريبي' : 'يمكنك كتابة الطلب بعد تفعيل AI'}</span></div>{error && <p className="landscape-ai-error" role="alert">{error}</p>}</section><div className="landscape-reference-wrap"><label htmlFor="landscape-reference-image" className={`landscape-ai-upload ${referenceImage ? 'has-image' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void handleReferenceImage(event.dataTransfer.files?.[0]); }}>
      {imageUrl ? <><img src={imageUrl} alt={`التصميم المعدل حسب الطلب: ${request}`} /><span className="landscape-ai-upload-shade" /><span className="landscape-ai-upload-selected"><Sparkles size={14} />التصميم الناتج</span><span className="landscape-ai-upload-change"><ImagePlus size={15} />ارفع صورة جديدة</span></> : referenceImage ? <><img src={referenceImage.previewUrl} alt="معاينة صورة الأرض المرجعية" /><span className="landscape-ai-upload-shade" /><span className="landscape-ai-upload-selected"><ImagePlus size={14} />{referenceImage.name}</span><span className="landscape-ai-upload-change"><ImagePlus size={15} />غيّر صورة الأرض</span></> : <span className="landscape-ai-upload-empty"><span className="landscape-ai-upload-icon">{preparingImage ? <LoaderCircle size={25} className="landscape-ai-spin" /> : <ImagePlus size={27} />}</span><strong>{preparingImage ? 'جارٍ تجهيز الصورة…' : 'ارفع صورة للمكان'}</strong><small>غرفة أو واجهة أو حديقة</small><span className="landscape-upload-button">اختر ملفًا</span><small>JPG، PNG، WebP · حتى 20 ميغابايت · أو اسحب الصورة إلى هنا</small></span>}
      <input id="landscape-reference-image" className="landscape-reference-input" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || preparingImage} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void handleReferenceImage(file); }} />
    </label>{referenceImage && <button type="button" className="landscape-reference-remove" onClick={() => { setReferenceImage(null); setImageUrl(''); }} aria-label="إزالة صورة الأرض" disabled={busy}><X size={15} /></button>}</div></section>
    <section className="landscape-ai-result" aria-label="مخطط التنفيذ وملاحظات المساعد">{imageGenerationFailed && <div className="landscape-image-fallback" role="status">تعذّر إخراج الصورة، لكن المخطط وملاحظات التنفيذ جاهزة. جرّب صورة أوضح أو أعد المحاولة؛ وإذا تكرر الفشل يلزم فحص إعدادات خدمة الصور.</div>}{operations.length > 0 && <LandscapePlan operations={operations} />}{assistantReply && <div className="landscape-ai-implementation-note"><span className="landscape-ai-answer-mark"><Sparkles size={16} /></span><div><strong>ملاحظات التنفيذ من المساعد</strong><p>{assistantReply}</p></div></div>}{assistantReply && <button type="button" className="landscape-ai-pdf" onClick={() => void downloadPdf()} disabled={pdfBusy}>{pdfBusy ? <LoaderCircle size={15} className="landscape-ai-spin" /> : <FileDown size={15} />}{pdfBusy ? 'جارٍ تجهيز PDF' : 'تنزيل المخطط PDF'}</button>}</section>
    <div ref={pdfRef} className="landscape-ai-pdf-export" aria-hidden="true"><div className="landscape-ai-pdf-brand">QADRI AI / LANDSCAPE</div><h2>مخطط مساعد الاندسكيب التنفيذي</h2><h3>طلب العميل</h3><p>{request}</p><h3>ملاحظات التنفيذ</h3><p>{assistantReply}</p></div>
  </main>;
}
