import { useEffect, useMemo, useState, type FormEvent, type CSSProperties, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Calculator, CheckCircle2, CircleDollarSign, Droplets, FileText, Leaf, LoaderCircle, MapPinned, Sparkles, Target, TrendingUp } from "lucide-react";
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

type Finance = {
  source: string;
  initialInvestment: number | null;
  annualOperatingCost: number | null;
  expectedProduction: number | null;
  salePrice: number | null;
  productionUnit: string;
  productionPeriod: string;
  basis: string;
  confidence: string;
  rationale: string;
  currency: string;
  lifeYears: number;
  discountRatePercent: number;
  annualRevenue: number | null;
  annualNetCashFlow: number | null;
  grossMarginPercent: number | null;
  paybackYears: number | null;
  breakEvenPrice: number | null;
  breakEvenQuantity: number | null;
  npv: number | null;
  irrPercent: number | null;
  totalRevenueOverLife: number | null;
  totalNetOverLife: number | null;
  score: number;
  verdict: string;
  cashFlow: Array<{ year: number; net: number; cumulative: number }>;
  scenarios: Array<{ name: string; annualRevenue: number | null; annualNet: number | null; paybackYears: number | null; npv: number | null }>;
  assumptions: string[];
};

type FeasibilityResult = {
  executiveSummary: string;
  market: {
    country: string;
    asOf: string;
    demand: string;
    priceBasis: string;
    priceConfidence: string;
    channels: string[];
    timing: string;
    competition: string;
    trend: string;
    strategy: string;
  };
  agronomy: { suitability: string; waterAdvice: string; seasonNotes: string };
  finance: Finance;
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

function fmt(value: number | null | undefined, currency?: string): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const text = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return currency ? `${text} ${currency}` : text;
}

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
  const progressLabel = useMemo(() => ["اقتراح أفضل نموذج مالي لمشروعك", "دراسة سوق الدولة", "حساب الجدوى من النموذج", "صياغة القرار"][step] ?? "تحليل ذكي", [step]);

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
        throw new Error(payload.error === "AI_NOT_CONFIGURED" ? "خدمة الذكاء الاصطناعي غير مفعّلة حاليًا." : payload.error === "MARKET_ANALYSIS_UNAVAILABLE" ? "تعذّر إعداد الدراسة الآن. حاول لاحقًا." : payload.error === "RATE_LIMITED" ? "تم الوصول للحد المؤقت للطلبات. حاول بعد دقيقة." : "تعذر إكمال دراسة الجدوى. حاول مرة أخرى.");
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
  const numOrNull = (value: string) => (value === "" ? null : Number(value));

  return <main className="feasibility-page" dir="rtl" style={{ "--feasibility-brand": primaryColor } as CSSProperties}>
    <section className="feasibility-hero"><div className="feasibility-hero__copy"><span className="feasibility-kicker"><Sparkles size={14} /> النظام يقترح — وأنت تقرر</span><h1>جدوى اقتصادية<br /><em>كاملة لمشروعك.</em></h1><p>عرّف مشروعك ومساحتك ودولتك فقط، وسيقترح النظام أفضل نموذج مالي مناسب له (تأسيس وتشغيل وإنتاج وسعر بيع)، ثم يحسب منه الجدوى كاملة: صافي الربح، نقطة التعادل، فترة الاسترداد، NPV وIRR — مع دراسة سوق وملاءمة زراعية ومخاطر وسيناريوهات. كل رقم مقترح موضح أساسه ودرجة الثقة فيه.</p><div className="feasibility-hero__stats"><span><strong>01</strong> نموذج مقترح لمشروعك</span><span><strong>02</strong> حسابات مالية كاملة</span><span><strong>03</strong> سيناريوهات حساسية</span></div></div><div className="feasibility-hero__orb"><img src="/greenhouse.png" alt="Greenhouse agriculture logo" /></div></section>

    <section className="feasibility-workspace"><div className="feasibility-form-column"><div className="feasibility-section-intro"><span className="feasibility-index">01 / INPUT</span><h2>عرّف مشروعك</h2><p>أدخل بيانات المشروع الأساسية فقط. النموذج المالي الكامل سيقترحه النظام ويراعي فيه نوع المشروع والمساحة والدولة والميزانية إن ذكرتها.</p></div>
    <form className="feasibility-form" onSubmit={submit}>
      <Field wide label="ماذا تريد أن تزرع أو تنفّذ؟"><input value={form.projectType} onChange={(e) => update("projectType", e.target.value)} placeholder="مثال: بندورة كرزية داخل بيوت بلاستيكية" /></Field>
      <Field label="الدولة"><select value={form.country} onChange={(e) => update("country", e.target.value)}><option>الأردن</option><option>السعودية</option><option>الإمارات</option><option>قطر</option><option>الكويت</option><option>عُمان</option><option>البحرين</option><option>مصر</option><option>العراق</option><option>فلسطين</option><option>المغرب</option><option>الجزائر</option><option>تونس</option><option>دولة أخرى</option></select></Field>
      <Field label={<><MapPinned size={14} /> المنطقة أو المدينة</>}><input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="المحافظة / المنطقة / المدينة" /></Field>
      <Field label={<><Droplets size={14} /> مصدر المياه</>}><input value={form.waterSource} onChange={(e) => update("waterSource", e.target.value)} placeholder="اكتب مصدر المياه، مثل: بئر ارتوازي أو شبكة مياه" /></Field>
      <Field label="حجم الأرض"><div className="feasibility-inline"><input type="number" min="0" step="0.1" value={form.landArea || ""} onChange={(e) => update("landArea", Number(e.target.value))} placeholder="0" /><select value={form.areaUnit} onChange={(e) => update("areaUnit", e.target.value)}><option>دونم</option><option>هكتار</option><option>متر مربع</option></select></div></Field>
      <Field label={<>الميزانية المتاحة <small>(اختياري)</small></>}><div className="feasibility-inline"><input type="number" min="0" value={form.budget ?? ""} onChange={(e) => update("budget", numOrNull(e.target.value))} placeholder="اتركه فارغًا" /><select value={form.currency} onChange={(e) => update("currency", e.target.value)}><option>دينار أردني</option><option>ريال سعودي</option><option>درهم إماراتي</option><option>ريال قطري</option><option>جنيه مصري</option><option>دينار عراقي</option><option>دولار أمريكي</option><option>يورو</option></select></div></Field>
      <Field wide label={<>ملاحظات تساعد الدراسة <small>(اختياري)</small></>}><textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="مثل: هل الأرض مملوكة؟ هل يوجد مشترٍ مسبق؟ هل المشروع مكشوف أم محمي؟" /></Field>
      <div className="feasibility-submit-row"><button className="feasibility-submit" type="submit" disabled={!canSubmit || loading}>{loading ? <><LoaderCircle className="spin" size={17} /> يجري بناء الدراسة الكاملة...</> : <><Sparkles size={17} /> اقترح نموذجي واحسب جدواه <ArrowLeft size={16} /></>}</button><span className="feasibility-secure">نموذج مقترح بأسبابه · حسابات كاملة · سيناريوهات</span></div>
    </form></div>

    <aside className="feasibility-side"><div className="feasibility-side__card"><span className="feasibility-index">02 / METHOD</span><h3>كيف تُبنى الدراسة؟</h3><Method icon={<Calculator />} title="نموذج مالي مقترح" detail="تأسيس · تشغيل · إنتاج · سعر بيع — بأسبابه" /><Method icon={<TrendingUp />} title="السوق المحلي" detail="الطلب والمنافسة والتوقيت وقنوات البيع" /><Method icon={<Leaf />} title="الملاءمة الزراعية" detail="المحصول والماء والموسمية" /><Method icon={<Target />} title="سيناريوهات" detail="متشائم / أساسي / متفائل" /><p className="feasibility-side__note-text">النموذج المقترح نقطة بداية واقعية مبنية على مشروعك ومساحتك ودولتك وميزانيتك، مع أساس كل رقم ودرجة الثقة. قبل التنفيذ الفعلي تُحسم الأرقام النهائية بعروض أسعار ومشترٍ حقيقي.</p></div></aside></section>

    {loading && <section className="feasibility-analysis-progress"><div><LoaderCircle className="spin" size={20} /><strong>يحلّل: {progressLabel}</strong></div><div className="progress-track"><span style={{ width: `${(step + 1) * 25}%` }} /></div><p>نقترح النموذج المالي الأنسب لمشروعك، ثم نحسب الجدوى كاملة ونبني عليها دراسة السوق والمخاطر...</p></section>}
    {error && <section className="feasibility-feedback is-error"><AlertTriangle size={19} /><span>{error}</span></section>}
    {result && <FeasibilityResults result={result} brandColor={primaryColor} />}
    <SubscriptionPaywall open={paywallOpen} onClose={() => setPaywallOpen(false)} feature="feasibility" />
  </main>;
}

function Field({ label, children, wide = false }: { label: ReactNode; children: ReactNode; wide?: boolean }) { return <div className={`feasibility-field${wide ? " feasibility-field--wide" : ""}`}><label>{label}</label>{children}</div>; }
function Method({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) { return <div className="feasibility-method"><span>{icon}</span><div><b>{title}</b><small>{detail}</small></div></div>; }

function downloadWordReport(result: FeasibilityResult) {
  const f = result.finance;
  const rows = (label: string, value: string) => `<tr><td>${label}</td><td>${value}</td></tr>`;
  const cashRows = f.cashFlow.map((c) => `<tr><td>${c.year === 0 ? "الاستثمار الأولي" : `السنة ${c.year}`}</td><td>${fmt(c.net, f.currency)}</td><td>${fmt(c.cumulative, f.currency)}</td></tr>`).join("");
  const scenarioRows = f.scenarios.map((s) => `<tr><td>${s.name}</td><td>${fmt(s.annualRevenue, f.currency)}</td><td>${fmt(s.annualNet, f.currency)}</td><td>${fmt(s.paybackYears)} سنة</td><td>${fmt(s.npv, f.currency)}</td></tr>`).join("");
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>دراسة جدوى اقتصادية</title><style>body{font-family:Arial,sans-serif;direction:rtl;line-height:1.9}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #999;padding:6px 10px;text-align:right}th{background:#020618;color:#fff}h1,h2{color:#020618}</style></head><body dir="rtl">
  <h1>دراسة جدوى اقتصادية شاملة</h1>
  <p><b>الدولة:</b> ${result.market.country} · <b>تاريخ الدراسة:</b> ${result.market.asOf} · <b>الحكم:</b> ${f.verdict} · <b>درجة الجدوى:</b> ${f.score}/100</p>
  <h2>الملخص التنفيذي</h2><p>${result.executiveSummary}</p>
  <h2>النموذج المالي المقترح من النظام</h2>
  <table><tr><th>البند</th><th>القيمة المقترحة</th></tr>
  ${rows("تكلفة الاستثمار الأولي / التأسيس", fmt(f.initialInvestment, f.currency))}
  ${rows("تكلفة التشغيل السنوية", fmt(f.annualOperatingCost, f.currency))}
  ${rows("الإنتاج المتوقع", `${fmt(f.expectedProduction)} ${f.productionUnit} لكل ${f.productionPeriod}`)}
  ${rows("سعر بيع الوحدة المقترح", fmt(f.salePrice, f.currency))}
  ${rows("عمر المشروع / معدل الخصم", `${f.lifeYears} سنة / ${f.discountRatePercent}%`)}
  ${rows("درجة ثقة النموذج", f.confidence)}
  </table>
  <p><b>أساس الأرقام المقترحة:</b> ${f.basis}</p><p><b>لماذا هذا النموذج:</b> ${f.rationale}</p>
  <h2>النتائج المالية المحسوبة من النموذج المقترح</h2>
  <table><tr><th>البند</th><th>القيمة</th></tr>
  ${rows("الإيراد السنوي", fmt(f.annualRevenue, f.currency))}
  ${rows("صافي التدفق السنوي", fmt(f.annualNetCashFlow, f.currency))}
  ${rows("هامش الربح", f.grossMarginPercent === null ? "—" : `${f.grossMarginPercent}%`)}
  ${rows("فترة الاسترداد", f.paybackYears === null ? "—" : `${f.paybackYears} سنة`)}
  ${rows("سعر التعادل للوحدة", fmt(f.breakEvenPrice, f.currency))}
  ${rows("كمية التعادل", fmt(f.breakEvenQuantity))}
  ${rows("صافي القيمة الحالية NPV", fmt(f.npv, f.currency))}
  ${rows("معدل العائد الداخلي IRR", f.irrPercent === null ? "—" : `${f.irrPercent}%`)}
  ${rows("إجمالي الإيرادات خلال عمر المشروع", fmt(f.totalRevenueOverLife, f.currency))}
  ${rows("صافي الربح الكلي خلال عمر المشروع", fmt(f.totalNetOverLife, f.currency))}
  </table>
  <h2>التدفقات النقدية السنوية</h2><table><tr><th>الفترة</th><th>صافي التدفق</th><th>التراكمي</th></tr>${cashRows}</table>
  <h2>سيناريوهات الحساسية</h2><table><tr><th>السيناريو</th><th>الإيراد السنوي</th><th>الصافي السنوي</th><th>الاسترداد</th><th>NPV</th></tr>${scenarioRows}</table>
  <h2>دراسة السوق</h2>
  <p><b>الطلب:</b> ${result.market.demand}</p><p><b>أساس السعر:</b> ${result.market.priceBasis} (ثقة: ${result.market.priceConfidence})</p>
  <p><b>قنوات البيع:</b> ${result.market.channels.join("، ")}</p><p><b>التوقيت:</b> ${result.market.timing}</p>
  <p><b>المنافسة:</b> ${result.market.competition}</p><p><b>الاتجاه:</b> ${result.market.trend}</p><p><b>الاستراتيجية:</b> ${result.market.strategy}</p>
  <h2>الملاءمة الزراعية</h2><p><b>الملاءمة:</b> ${result.agronomy.suitability}</p><p><b>الماء:</b> ${result.agronomy.waterAdvice}</p><p><b>الموسمية:</b> ${result.agronomy.seasonNotes}</p>
  <h2>المخاطر</h2><ul>${result.risks.map((r) => `<li>${r}</li>`).join("")}</ul>
  <h2>الخطوات التالية</h2><ol>${result.actions.map((a) => `<li>${a}</li>`).join("")}</ol>
  <h2>الافتراضات</h2><ul>${f.assumptions.map((a) => `<li>${a}</li>`).join("")}</ul>
  <p>${result.disclaimer}</p>
  </body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "economic-feasibility-study.doc";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function FeasibilityResults({ result, brandColor }: { result: FeasibilityResult; brandColor: string }) {
  const f = result.finance;
  return <section className="feasibility-results" style={{ "--feasibility-brand": brandColor } as CSSProperties}>
    <div className="results-heading"><div><span className="feasibility-kicker"><CheckCircle2 size={14} /> 03 / الدراسة الشاملة</span><h2>الصورة الكاملة لمشروعك</h2><p>{result.executiveSummary}</p></div>
    <div className="feasibility-score"><span>درجة الجدوى المحسوبة</span><strong>{f.score}<small>/100</small></strong><b>{f.verdict}</b></div></div>
    <div className="market-meta"><span>الدولة: {result.market.country}</span><span>تاريخ الدراسة: {result.market.asOf}</span><span>النموذج: {f.source}</span><span>ثقة النموذج: {f.confidence}</span><span>العملة: {f.currency}</span></div>

    <div className="finance-kpis">
      <div className="finance-kpi"><span>الإيراد السنوي المقترح</span><strong>{fmt(f.annualRevenue, f.currency)}</strong><small>إنتاج × سعر البيع المقترح</small></div>
      <div className="finance-kpi"><span>صافي التدفق السنوي</span><strong>{fmt(f.annualNetCashFlow, f.currency)}</strong><small>هامش الربح: {f.grossMarginPercent === null ? "—" : `${f.grossMarginPercent}%`}</small></div>
      <div className="finance-kpi"><span>فترة الاسترداد</span><strong>{fmt(f.paybackYears)} سنة</strong><small>من صافي التدفق السنوي</small></div>
      <div className="finance-kpi"><span>صافي القيمة الحالية NPV</span><strong>{fmt(f.npv, f.currency)}</strong><small>بمعدل خصم {f.discountRatePercent}% على {f.lifeYears} سنوات</small></div>
      <div className="finance-kpi"><span>العائد الداخلي IRR</span><strong>{f.irrPercent === null ? "—" : `${f.irrPercent}%`}</strong><small>مقارنة بمعدل الخصم {f.discountRatePercent}%</small></div>
      <div className="finance-kpi"><span>سعر / كمية التعادل</span><strong>{fmt(f.breakEvenPrice, f.currency)}</strong><small>أو بيع {fmt(f.breakEvenQuantity)} {f.productionUnit} لتغطية التشغيل</small></div>
    </div>

    <div className="finance-tables">
      <div className="finance-table-card"><h3>النموذج المالي المقترح من النظام</h3><table><tbody>
        <tr><td>تكلفة التأسيس الأولية</td><td>{fmt(f.initialInvestment, f.currency)}</td></tr>
        <tr><td>تكلفة التشغيل السنوية</td><td>{fmt(f.annualOperatingCost, f.currency)}</td></tr>
        <tr><td>الإنتاج المتوقع</td><td>{fmt(f.expectedProduction)} {f.productionUnit} لكل {f.productionPeriod}</td></tr>
        <tr><td>سعر بيع الوحدة المقترح</td><td>{fmt(f.salePrice, f.currency)}</td></tr>
        <tr><td>عمر المشروع / معدل الخصم</td><td>{f.lifeYears} سنة / {f.discountRatePercent}%</td></tr>
      </tbody></table><p className="finance-table-note"><b>أساس الأرقام:</b> {f.basis}</p><p className="finance-table-note"><b>لماذا هذا النموذج:</b> {f.rationale}</p></div>
      <div className="finance-table-card"><h3>التدفقات النقدية السنوية</h3><table><thead><tr><th>الفترة</th><th>صافي التدفق</th><th>التراكمي</th></tr></thead><tbody>{f.cashFlow.map((c) => <tr key={c.year}><td>{c.year === 0 ? "الاستثمار الأولي" : `السنة ${c.year}`}</td><td>{fmt(c.net, f.currency)}</td><td>{fmt(c.cumulative, f.currency)}</td></tr>)}</tbody></table><p className="finance-table-note">إجمالي إيرادات عمر المشروع: {fmt(f.totalRevenueOverLife, f.currency)} · صافي الربح الكلي: {fmt(f.totalNetOverLife, f.currency)}</p></div>
    </div>

    <div className="finance-table-card finance-scenarios-card"><h3>سيناريوهات الحساسية (من النموذج المقترح)</h3><table><thead><tr><th>السيناريو</th><th>الإيراد السنوي</th><th>الصافي السنوي</th><th>الاسترداد</th><th>NPV</th></tr></thead><tbody>{f.scenarios.map((s) => <tr key={s.name}><td>{s.name}</td><td>{fmt(s.annualRevenue, f.currency)}</td><td>{fmt(s.annualNet, f.currency)}</td><td>{fmt(s.paybackYears)} سنة</td><td>{fmt(s.npv, f.currency)}</td></tr>)}</tbody></table></div>

    <div className="results-grid">
      <ResultCard title="دراسة السوق" icon={<TrendingUp />}><p><b>الطلب:</b> {result.market.demand}</p><p><b>أساس السعر:</b> {result.market.priceBasis}</p><p><b>درجة ثقة السعر:</b> {result.market.priceConfidence}</p><p><b>التوقيت:</b> {result.market.timing}</p><p><b>المنافسة:</b> {result.market.competition}</p><p><b>الاتجاه:</b> {result.market.trend}</p><div className="result-tags">{result.market.channels.map((item) => <span key={item}>{item}</span>)}</div></ResultCard>
      <ResultCard title="استراتيجية الدخول" icon={<Target />}><p>{result.market.strategy}</p><ol>{result.actions.slice(0, 3).map((item) => <li key={item}>{item}</li>)}</ol></ResultCard>
      <ResultCard title="الملاءمة الزراعية" icon={<Leaf />}><p><b>الملاءمة:</b> {result.agronomy.suitability}</p><p><b>الماء:</b> {result.agronomy.waterAdvice}</p><p><b>الموسمية:</b> {result.agronomy.seasonNotes}</p></ResultCard>
      <ResultCard title="أساس الحسابات" icon={<CircleDollarSign />}><p><b>الحكم:</b> {f.verdict}</p><p><b>درجة الجدوى:</b> {f.score}/100 — محسوبة من NPV والعائد الداخلي والهامش والاسترداد من النموذج المقترح.</p><ul>{f.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></ResultCard>
    </div>

    <div className="results-bottom">
      <div><h3><AlertTriangle size={16} /> المخاطر</h3><ul>{result.risks.map((item) => <li key={item}>{item}</li>)}</ul></div>
      <div className="results-actions"><h3><CheckCircle2 size={16} /> الخطوات الذكية التالية</h3><ol>{result.actions.map((item) => <li key={item}>{item}</li>)}</ol><p className="result-disclaimer">{result.disclaimer}</p></div>
    </div>

    <div className="feasibility-download-row"><button type="button" className="feasibility-download" onClick={() => downloadWordReport(result)}><FileText size={16} /> تنزيل الدراسة كاملة (Word)</button><span>تقرير واحد يشمل النموذج المقترح بأسبابه والحسابات والتدفقات والسيناريوهات والسوق والمخاطر والخطوات</span></div>
  </section>;
}
function ResultCard({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) { return <article className="result-card"><div className="result-card__title">{icon}<h3>{title}</h3></div>{children}</article>; }
