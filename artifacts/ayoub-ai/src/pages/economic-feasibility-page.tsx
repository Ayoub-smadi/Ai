import { useEffect, useMemo, useState, type FormEvent, type CSSProperties, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle2, CircleDollarSign, Droplets, Leaf, LoaderCircle, MapPinned, Sparkles, Target, TrendingUp } from "lucide-react";
import "./economic-feasibility-page.css";
import { getCurrentAccount } from "@/lib/user-account";
import { getGuestId } from "@/lib/guest-identity";
import { getCurrentAccessToken } from "@/lib/supabase";
import { fetchAiEntitlements, type AiEntitlementStatus } from "@/lib/ai-entitlements";
import SubscriptionPaywall from "@/components/subscription-paywall";

type FeasibilityInput = {
  projectType: string;
  country: string;
  location: string;
  waterSource: string;
  landArea: number;
  areaUnit: string;
  currency: string;
  budget: number | null;
  notes: string;
};
type FeasibilityResult = {
  executiveSummary: string;
  verdict: "مناسب" | "مناسب بشروط" | "يحتاج دراسة ميدانية";
  score: number;
  successProbability: number;
  market: {
    country: string;
    asOf: string;
    demand: string;
    priceRange: string;
    channels: string[];
    timing: string;
    competition: string;
    trend: string;
    strategy: string;
  };
  agronomy: { suitability: string; productionEstimate: string; waterAdvice: string };
  finance: { estimatedCosts: string; estimatedRevenue: string; breakEven: string; assumptions: string[] };
  risks: string[];
  actions: string[];
  disclaimer: string;
};
const initialForm: FeasibilityInput = {
  projectType: "",
  country: "الأردن",
  location: "",
  waterSource: "",
  landArea: 0,
  areaUnit: "دونم",
  currency: "دينار أردني",
  budget: null,
  notes: "",
};

export default function EconomicFeasibilityPage({ primaryColor = "#020618" }: { primaryColor?: string }) {
  useEffect(() => { document.body.classList.add("economic-feasibility-view"); return () => document.body.classList.remove("economic-feasibility-view"); }, []);
  const account = getCurrentAccount();
  const guestId = getGuestId();
  const [entitlement, setEntitlement] = useState<AiEntitlementStatus | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  useEffect(() => { const controller = new AbortController(); fetchAiEntitlements(account?.id || guestId, controller.signal, !account).then(setEntitlement).catch(() => undefined); return () => controller.abort(); }, [account?.id, guestId]);
  const [form, setForm] = useState<FeasibilityInput>(initialForm);
  const [result, setResult] = useState<FeasibilityResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const canSubmit = form.projectType.trim() && form.country.trim() && form.location.trim() && form.waterSource.trim() && form.landArea > 0;
  const progressLabel = useMemo(() => ["فهم المشروع", "دراسة سوق الدولة", "حساب الجدوى", "صياغة القرار"][step] ?? "تحليل ذكي", [step]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");
    setResult(null);
    setStep(0);
    const timer = window.setInterval(() => setStep((current) => Math.min(current + 1, 3)), 1100);
    try {
      const accessToken = await getCurrentAccessToken();
      const response = await fetch("/api/economic-feasibility", { method: "POST", headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, body: JSON.stringify({ ...form, ...(account ? { accountId: account.id } : { guestId }) }) });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 402) { setPaywallOpen(true); void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined); return; }
      if (!response.ok) {
        throw new Error(payload.error === "AI_NOT_CONFIGURED" ? "خدمة الذكاء الاصطناعي غير مفعّلة حاليًا." : payload.error === "MARKET_ANALYSIS_UNAVAILABLE" ? "تعذّر إعداد تحليل سوق موثوق الآن؛ لم نعرض أرقامًا عامة أو نتيجة بديلة. حاول المحاولة لاحقًا." : payload.error === "RATE_LIMITED" ? "تم الوصول للحد المؤقت للطلبات. حاول بعد دقيقة." : "تعذر إكمال دراسة الجدوى. حاول مرة أخرى.");
      }
      setResult(payload.result as FeasibilityResult);
      void fetchAiEntitlements(account?.id || guestId, undefined, !account).then(setEntitlement).catch(() => undefined);
      setStep(3);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "حدث خطأ غير متوقع.");
    } finally {
      window.clearInterval(timer);
      setLoading(false);
    }
  }
  const update = (key: keyof FeasibilityInput, value: string | number | null) => setForm((current) => ({ ...current, [key]: value }));

  return <main className="feasibility-page" dir="rtl" style={{ "--feasibility-brand": primaryColor } as CSSProperties}>
    <section className="feasibility-hero"><div className="feasibility-hero__copy"><span className="feasibility-kicker"><Sparkles size={14} /> قرار زراعي أوضح</span><h1>جدوى اقتصادية<br /><em>تبدأ من أرضك.</em></h1><p>أدخل تفاصيل مشروعك، وسيبني الذكاء الاصطناعي دراسة شاملة للسوق في دولتك، الملاءمة الزراعية، التكاليف، نسبة النجاح، والمخاطر.</p><div className="feasibility-hero__stats"><span><strong>01</strong> سوق الدولة واليوم</span><span><strong>02</strong> تحليل مالي وزراعي</span><span><strong>03</strong> قرار قابل للتنفيذ</span></div></div><div className="feasibility-hero__orb"><img src="/greenhouse.png" alt="Greenhouse agriculture logo" /></div></section>
    <section className="feasibility-workspace"><div className="feasibility-form-column"><div className="feasibility-section-intro"><span className="feasibility-index">01 / INPUT</span><h2>عرّف مشروعك</h2><p>كلما كانت التفاصيل أدق، كانت دراسة السوق والقرار المالي أكثر فائدة.</p></div><form className="feasibility-form" onSubmit={submit}><Field wide label="ماذا تريد أن تزرع أو تنفّذ؟"><input value={form.projectType} onChange={(e) => update("projectType", e.target.value)} placeholder="مثال: بندورة كرزية داخل بيوت بلاستيكية" /></Field><Field label="الدولة"><select value={form.country} onChange={(e) => update("country", e.target.value)}><option>الأردن</option><option>السعودية</option><option>الإمارات</option><option>قطر</option><option>الكويت</option><option>عُمان</option><option>البحرين</option><option>مصر</option><option>العراق</option><option>فلسطين</option><option>المغرب</option><option>الجزائر</option><option>تونس</option><option>دولة أخرى</option></select></Field><Field label={<><MapPinned size={14} /> المنطقة أو المدينة</>}><input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="المحافظة / المنطقة / المدينة" /></Field><Field label={<><Droplets size={14} /> مصدر المياه</>}><input value={form.waterSource} onChange={(e) => update("waterSource", e.target.value)} placeholder="اكتب مصدر المياه، مثل: بئر ارتوازي أو شبكة مياه" /></Field><Field label="حجم الأرض"><div className="feasibility-inline"><input type="number" min="0" step="0.1" value={form.landArea || ""} onChange={(e) => update("landArea", Number(e.target.value))} placeholder="0" /><select value={form.areaUnit} onChange={(e) => update("areaUnit", e.target.value)}><option>دونم</option><option>هكتار</option><option>متر مربع</option></select></div></Field><Field label={<>الميزانية المتاحة <small>(اختياري)</small></>}><div className="feasibility-inline"><input type="number" min="0" value={form.budget ?? ""} onChange={(e) => update("budget", e.target.value ? Number(e.target.value) : null)} placeholder="اتركه فارغًا" /><select value={form.currency} onChange={(e) => update("currency", e.target.value)}><option>دينار أردني</option><option>ريال سعودي</option><option>درهم إماراتي</option><option>ريال قطري</option><option>دولار أمريكي</option><option>يورو</option></select></div></Field><Field wide label={<>ملاحظات تساعد الدراسة <small>(اختياري)</small></>}><textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="مثل: هل الأرض مملوكة؟ هل يوجد مشترٍ مسبق؟ هل المشروع مكشوف أم محمي؟" /></Field><div className="feasibility-submit-row"><button className="feasibility-submit" type="submit" disabled={!canSubmit || loading}>{loading ? <><LoaderCircle className="spin" size={17} /> يجري بناء الدراسة الشاملة...</> : <><Sparkles size={17} /> حلّل مشروعي <ArrowLeft size={16} /></>}</button><span className="feasibility-secure">تحليل ذكي · دراسة بتاريخ اليوم</span></div></form></div><aside className="feasibility-side"><div className="feasibility-side__card"><span className="feasibility-index">02 / METHOD</span><h3>ماذا سيحلّل الذكاء الاصطناعي؟</h3><Method icon={<TrendingUp />} title="السوق المحلي" detail="الطلب والمنافسة والتوقيت" /><Method icon={<Leaf />} title="الملاءمة الزراعية" detail="المحصول والماء والمساحة" /><Method icon={<CircleDollarSign />} title="القرار المالي" detail="التكاليف والإيرادات والتعادل" /><Method icon={<Target />} title="نسبة النجاح" detail="مؤشر تقديري وخطوات عملية" /></div></aside></section>
    {loading && <section className="feasibility-analysis-progress"><div><LoaderCircle className="spin" size={20} /><strong>يحلّل: {progressLabel}</strong></div><div className="progress-track"><span style={{ width: `${(step + 1) * 25}%` }} /></div><p>نربط الدولة والموقع بالسوق والإنتاج والقرار المالي...</p></section>}{error && <section className="feasibility-feedback is-error"><AlertTriangle size={19} /><span>{error}</span></section>}{result && <FeasibilityResults result={result} brandColor={primaryColor} />}
    <SubscriptionPaywall open={paywallOpen} onClose={() => setPaywallOpen(false)} feature="feasibility" />
  </main>;
}
function Field({ label, children, wide = false }: { label: ReactNode; children: ReactNode; wide?: boolean }) { return <div className={`feasibility-field${wide ? " feasibility-field--wide" : ""}`}><label>{label}</label>{children}</div>; }
function Method({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) { return <div className="feasibility-method"><span>{icon}</span><div><b>{title}</b><small>{detail}</small></div></div>; }
function FeasibilityResults({ result, brandColor }: { result: FeasibilityResult; brandColor: string }) { return <section className="feasibility-results" style={{ "--feasibility-brand": brandColor } as CSSProperties}><div className="results-heading"><div><span className="feasibility-kicker"><CheckCircle2 size={14} /> 03 / الدراسة الشاملة</span><h2>الصورة الكاملة لمشروعك</h2><p>{result.executiveSummary}</p></div><div className="feasibility-score"><span>نسبة نجاح تقديرية</span><strong>{result.successProbability}<small>%</small></strong><b>{result.verdict}</b></div></div><div className="market-meta"><span>الدولة: {result.market.country}</span><span>تاريخ الدراسة: {result.market.asOf}</span></div><div className="results-grid"><ResultCard title="دراسة السوق" icon={<TrendingUp />}><p><b>الطلب:</b> {result.market.demand}</p><p><b>نطاق السعر:</b> {result.market.priceRange}</p><p><b>التوقيت:</b> {result.market.timing}</p><p><b>المنافسة:</b> {result.market.competition}</p><p><b>الاتجاه:</b> {result.market.trend}</p><div className="result-tags">{result.market.channels.map((item) => <span key={item}>{item}</span>)}</div></ResultCard><ResultCard title="استراتيجية الدخول" icon={<Target />}><p>{result.market.strategy}</p><ol>{result.actions.slice(0, 3).map((item) => <li key={item}>{item}</li>)}</ol></ResultCard><ResultCard title="الإنتاج والمواءمة" icon={<Leaf />}><p><b>الملاءمة:</b> {result.agronomy.suitability}</p><p><b>الإنتاج المتوقع:</b> {result.agronomy.productionEstimate}</p><p><b>الماء:</b> {result.agronomy.waterAdvice}</p></ResultCard><ResultCard title="النموذج المالي" icon={<CircleDollarSign />}><p><b>التكاليف:</b> {result.finance.estimatedCosts}</p><p><b>الإيرادات:</b> {result.finance.estimatedRevenue}</p><p><b>نقطة التعادل:</b> {result.finance.breakEven}</p></ResultCard></div><div className="results-bottom"><div><h3><AlertTriangle size={16} /> المخاطر والافتراضات</h3><ul>{result.risks.map((item) => <li key={item}>{item}</li>)}</ul><p className="result-assumptions">{result.finance.assumptions.join(" · ")}</p></div><div className="results-actions"><h3><CheckCircle2 size={16} /> الخطوات الذكية التالية</h3><ol>{result.actions.map((item) => <li key={item}>{item}</li>)}</ol><p className="result-disclaimer">{result.disclaimer}</p></div></div></section>; }
function ResultCard({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) { return <article className="result-card"><div className="result-card__title">{icon}<h3>{title}</h3></div>{children}</article>; }
