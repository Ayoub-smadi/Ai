import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ArrowRight, BrainCircuit, FileImage, FileDown, LoaderCircle, MapPinned, Sparkles, Upload, X } from 'lucide-react';
import { Link } from 'wouter';
import { getCurrentAccount } from '@/lib/user-account';
import { getGuestId } from '@/lib/guest-identity';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-editor-unified.css';

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1800;

type AiResult = {
  reply?: string;
  operations?: unknown[];
};

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const longestEdge = Math.max(image.naturalWidth, image.naturalHeight);
      const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(1, longestEdge));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('تعذر تجهيز الصورة.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر قراءة الصورة.'));
    };
    image.src = objectUrl;
  });
}

function errorMessage(value: unknown): string {
  if (value && typeof value === 'object' && 'error' in value && typeof value.error === 'string') {
    const code = value.error;
    if (code === 'AI_NOT_CONFIGURED') return 'المساعد ينتظر تفعيل خدمة AI على خادم الموقع.';
    if (code === 'ACCOUNT_REQUIRED') return 'تعذر إنشاء هوية جلسة التحليل. أعد تحميل الصفحة وحاول مرة أخرى.';
    if (code === 'SUBSCRIPTION_REQUIRED') return 'انتهت المحاولات المجانية للمساعد. فعّل الاشتراك للمتابعة.';
    if (code === 'RATE_LIMITED') return 'تم الوصول إلى حد الطلبات المؤقت. انتظر قليلًا ثم أعد المحاولة.';
    if (code === 'INVALID_REQUEST') return 'أعد اختيار صورة واكتب طلبك بوضوح.';
  }
  return 'تعذر تشغيل مساعد الاندسكيب الآن. حاول مرة أخرى.';
}

export default function LandscapeEditorPage() {
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [request, setRequest] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState('');
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('اختر ملف صورة للارض أو الحديقة.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('حجم الصورة كبير. اختر صورة أصغر من 12 ميغابايت.');
      return;
    }
    try {
      setImageDataUrl(await readImage(file));
      setFileName(file.name);
      setAssistantReply('');
    } catch (imageError) {
      setError(imageError instanceof Error ? imageError.message : 'تعذر تجهيز الصورة.');
    }
  };

  const removeImage = () => {
    setImageDataUrl('');
    setFileName('');
    setAssistantReply('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const generatePlan = async () => {
    const message = request.trim();
    if (!imageDataUrl || !message || busy) return;
    setBusy(true);
    setError('');
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch('/api/landscape-ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          ...(account ? { accountId: account.id } : { guestId }),
          message,
          siteImage: imageDataUrl,
          history: [],
          plan: { items: [], availablePlants: [], drawings: [], textNotes: [] },
        }),
      });
      const data = await response.json().catch(() => null) as AiResult | { error?: string } | null;
      if (!response.ok) throw new Error(errorMessage(data));
      const result = data as AiResult;
      if (!result.reply?.trim()) throw new Error('وصل رد فارغ من المساعد.');
      setAiReady(true);
      setAssistantReply(result.reply.trim());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تشغيل مساعد الاندسكيب الآن.');
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = async () => {
    if (!pdfRef.current || !imageDataUrl || !assistantReply || pdfBusy) return;
    setPdfBusy(true);
    setError('');
    try {
      await document.fonts?.ready;
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(pdfRef.current, { scale: 2, backgroundColor: '#fff', useCORS: true, logging: false });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const width = pageWidth - margin * 2;
      const height = Math.min(pageHeight - margin * 2, (canvas.height * width) / canvas.width);
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', margin, margin, width, height);
      pdf.setProperties({ title: 'مخطط الاندسكيب الذكي', subject: 'تحليل صورة الارض والحديقة' });
      pdf.save('مخطط-الاندسكيب-الذكي.pdf');
    } catch {
      setError('تعذر إنشاء ملف PDF. أعد المحاولة.');
    } finally {
      setPdfBusy(false);
    }
  };

  return <main className="landscape-ai-page" dir="rtl">
    <header className="landscape-ai-header">
      <div className="landscape-ai-header-copy">
        <Link href="/" className="landscape-ai-back"><ArrowRight size={16} />العودة للموقع</Link>
        <div className="landscape-ai-eyebrow">QADRI AI / LANDSCAPE</div>
        <h1>مساعد الاندسكيب الذكي</h1>
        <p>ارفع صورة المكان، اكتب طلبك كما تريده، واترك للمساعد قراءة المساحة واقتراح مخطط عملي لها.</p>
      </div>
      <div className={`landscape-ai-status ${aiReady ? 'is-ready' : ''}`}><span />{aiReady === null ? 'جارٍ التحقق من AI' : aiReady ? 'المساعد متصل' : 'المساعد بانتظار التفعيل'}</div>
    </header>

    <section className="landscape-ai-builder" aria-label="إنشاء مخطط لاندسكيب">
      <button type="button" className={`landscape-ai-upload ${imageDataUrl ? 'has-image' : ''}`} onClick={() => fileInputRef.current?.click()} aria-label="رفع صورة الارض أو الحديقة">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={(event) => void handleImage(event)} hidden />
        {imageDataUrl ? <><img src={imageDataUrl} alt="صورة الارض أو الحديقة" /><span className="landscape-ai-upload-shade" /><span className="landscape-ai-upload-selected"><FileImage size={15} />{fileName || 'الصورة المختارة'}</span><span className="landscape-ai-upload-change"><Upload size={15} />تغيير الصورة</span></> : <span className="landscape-ai-upload-empty"><span className="landscape-ai-upload-icon"><Upload size={25} /></span><strong>اضغط لرفع صورة الارض أو الحديقة</strong><small>صورة واضحة للمساحة التي تريد تنسيقها</small></span>}
      </button>

      <section className="landscape-ai-brief" aria-label="طلب المستخدم للمساعد">
        <div className="landscape-ai-brief-top"><span className="landscape-ai-avatar"><BrainCircuit size={21} /></span><div><span className="landscape-ai-eyebrow">SMART ASSISTANT</span><h2>ماذا تريد من الاندسكيب؟</h2></div><Sparkles size={19} className="landscape-ai-sparkle" /></div>
        <p className="landscape-ai-brief-note">اكتب المطلوب بالضبط: التوزيع، النباتات، الجلسة، الممرات، الألوان أو أي تفصيل تريده في الصورة.</p>
        <textarea value={request} onChange={(event) => setRequest(event.target.value)} maxLength={4000} rows={7} placeholder="مثال: أريد جلسة عائلية في الجهة اليمنى، عشبًا في المنتصف، وأشجارًا قليلة حول السور مع ممر واضح للمدخل…" />
        <div className="landscape-ai-actions"><button type="button" className="landscape-ai-generate" onClick={() => void generatePlan()} disabled={!imageDataUrl || !request.trim() || busy}>{busy ? <LoaderCircle size={17} className="landscape-ai-spin" /> : <Sparkles size={17} />} {busy ? 'جارٍ تحليل الصورة…' : 'أنشئ المخطط بالذكاء الاصطناعي'}</button><span>{imageDataUrl ? 'الصورة جاهزة للتحليل' : 'ابدأ برفع صورة'}</span></div>
        {error && <p className="landscape-ai-error" role="alert">{error}</p>}
      </section>
    </section>

    <section className="landscape-ai-result" aria-label="مساحة عرض الاندسكيب">
      <div className="landscape-ai-result-bar"><div><span className="landscape-ai-eyebrow">LANDSCAPE VIEW</span><strong>مساحة الاندسكيب</strong></div><button type="button" className="landscape-ai-pdf" onClick={() => void downloadPdf()} disabled={!imageDataUrl || !assistantReply || pdfBusy}>{pdfBusy ? <LoaderCircle size={15} className="landscape-ai-spin" /> : <FileDown size={15} />}{pdfBusy ? 'جارٍ تجهيز PDF' : 'تنزيل المخطط PDF'}</button></div>
      <div className={`landscape-ai-canvas ${imageDataUrl ? 'has-image' : ''}`}>
        {imageDataUrl ? <img src={imageDataUrl} alt="المكان المراد تنسيقه" /> : <div className="landscape-ai-canvas-empty"><MapPinned size={42} /><strong>ستظهر صورة الارض أو الحديقة هنا</strong><span>ارفع الصورة من البطاقة أعلاه لتصبح مساحة الاندسكيب جاهزة للتحليل.</span></div>}
        {assistantReply && <div className="landscape-ai-answer"><span className="landscape-ai-answer-mark"><Sparkles size={14} /></span><p>{assistantReply}</p></div>}
      </div>
    </section>

    <div ref={pdfRef} className="landscape-ai-pdf-export" aria-hidden="true">
      <img src={imageDataUrl || '/hero-slide-1.png'} alt="" />
      <p>{request}</p>
      <p>{assistantReply}</p>
    </div>

    {imageDataUrl && <button type="button" className="landscape-ai-remove-image" onClick={removeImage} aria-label="حذف الصورة المختارة"><X size={15} /> حذف الصورة</button>}
  </main>;
}
