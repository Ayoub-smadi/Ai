import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BrainCircuit, FileDown, LoaderCircle, MapPinned, Sparkles, WandSparkles } from 'lucide-react';
import { Link } from 'wouter';
import { getCurrentAccount } from '@/lib/user-account';
import { getGuestId } from '@/lib/guest-identity';
import { getCurrentAccessToken } from '@/lib/supabase';
import './landscape-editor-unified.css';

type AiResult = {
  reply?: string;
  operations?: unknown[];
};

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

const quickRequests = [
  'صمّم حديقة منزلية مودرن فيها جلسة عائلية وممر وإضاءة ليلية.',
  'اقترح توزيعًا عمليًا لنباتات تتحمل الحرارة وقلة المياه حول المدخل.',
  'أنشئ فكرة لحديقة صغيرة فيها عشب، أشجار ظل، ومكان مريح للجلوس.',
];

export default function LandscapeEditorPage() {
  const [request, setRequest] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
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

  const generatePlan = async () => {
    const message = request.trim();
    if (!message || busy) return;
    setBusy(true);
    setError('');
    setAssistantReply('');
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
    if (!pdfRef.current || !assistantReply || pdfBusy) return;
    setPdfBusy(true);
    setError('');
    try {
      await document.fonts?.ready;
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(pdfRef.current, { scale: 2, backgroundColor: '#fff', logging: false });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const width = pageWidth - margin * 2;
      const height = Math.min(pageHeight - margin * 2, (canvas.height * width) / canvas.width);
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', margin, margin, width, height);
      pdf.setProperties({ title: 'نتيجة مساعد الاندسكيب الذكي', subject: 'اقتراح تصميم مساحة خارجية' });
      pdf.save('نتيجة-مساعد-الاندسكيب.pdf');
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
        <h1>صمّم مساحتك مع AI</h1>
        <p>اكتب فكرتك كما تتخيلها، وسيحوّلها المساعد إلى اقتراح عملي لتنسيق الحديقة أو المساحة الخارجية.</p>
      </div>
      <div className={`landscape-ai-status ${aiReady ? 'is-ready' : ''}`}><span />{aiReady === null ? 'جارٍ التحقق من AI' : aiReady ? 'المساعد متصل' : 'المساعد بانتظار التفعيل'}</div>
    </header>

    <section className="landscape-ai-builder" aria-label="اكتب طلب تصميم الاندسكيب">
      <section className="landscape-ai-brief landscape-ai-brief-full" aria-label="طلب المستخدم للمساعد">
        <div className="landscape-ai-brief-top"><span className="landscape-ai-avatar"><BrainCircuit size={21} /></span><div><span className="landscape-ai-eyebrow">SMART ASSISTANT</span><h2>ماذا تريد أن يصمّم لك AI؟</h2></div><Sparkles size={19} className="landscape-ai-sparkle" /></div>
        <p className="landscape-ai-brief-note">اكتب كل ما تريده: نوع الحديقة، المساحة، النباتات، الجلسة، الممرات، الألوان، الإضاءة أو أي تفاصيل أخرى.</p>
        <textarea value={request} onChange={(event) => setRequest(event.target.value)} maxLength={4000} rows={9} placeholder="مثال: أريد تصميم حديقة أمامية صغيرة بطابع مودرن، فيها ممر من البوابة إلى المدخل، شجرتا ظل، أحواض زهور وإضاءة هادئة…" />
        <div className="landscape-ai-quick-requests" aria-label="طلبات مقترحة">
          <span>أفكار سريعة:</span>
          {quickRequests.map((item) => <button key={item} type="button" onClick={() => { setRequest(item); setAssistantReply(''); setError(''); }}>{item}</button>)}
        </div>
        <div className="landscape-ai-actions"><button type="button" className="landscape-ai-generate" onClick={() => void generatePlan()} disabled={!request.trim() || busy}>{busy ? <LoaderCircle size={17} className="landscape-ai-spin" /> : <WandSparkles size={17} />} {busy ? 'جارٍ إعداد النتيجة…' : 'أعطني النتيجة بالذكاء الاصطناعي'}</button><span>{aiReady ? 'اكتب طلبك وسيقترح AI تصورًا مناسبًا' : 'يمكنك كتابة الطلب وتجربته بعد تفعيل AI'}</span></div>
        {error && <p className="landscape-ai-error" role="alert">{error}</p>}
      </section>
    </section>

    <section className="landscape-ai-result" aria-label="نتيجة مساعد الاندسكيب">
      <div className="landscape-ai-result-bar"><div><span className="landscape-ai-eyebrow">AI RESPONSE</span><strong>نتيجة طلبك</strong></div><button type="button" className="landscape-ai-pdf" onClick={() => void downloadPdf()} disabled={!assistantReply || pdfBusy}>{pdfBusy ? <LoaderCircle size={15} className="landscape-ai-spin" /> : <FileDown size={15} />}{pdfBusy ? 'جارٍ تجهيز PDF' : 'تنزيل النتيجة PDF'}</button></div>
      <div className={`landscape-ai-canvas ${assistantReply ? 'has-answer' : ''}`}>
        {assistantReply ? <div className="landscape-ai-answer-card"><span className="landscape-ai-answer-mark"><Sparkles size={16} /></span><div><strong>اقتراح مساعد الاندسكيب</strong><p>{assistantReply}</p></div></div> : <div className="landscape-ai-canvas-empty"><MapPinned size={42} /><strong>ستظهر النتيجة هنا</strong><span>اكتب طلبك في الصندوق أعلاه ليعطيك AI اقتراحًا مخصصًا للتصميم.</span></div>}
      </div>
    </section>

    <div ref={pdfRef} className="landscape-ai-pdf-export" aria-hidden="true">
      <div className="landscape-ai-pdf-brand">QADRI AI / LANDSCAPE</div>
      <h2>نتيجة مساعد الاندسكيب الذكي</h2>
      <h3>الطلب</h3>
      <p>{request}</p>
      <h3>النتيجة</h3>
      <p>{assistantReply}</p>
    </div>
  </main>;
}
