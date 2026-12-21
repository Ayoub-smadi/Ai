import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";
import { accountKeyFrom, consumeFreeUse, hasActiveSubscription } from "../lib/ai-entitlements";

const router: IRouter = Router();
const requestSchema = z.object({
  accountId: z.string().max(128).optional(),
  guestId: z.string().max(128).optional(),
  projectType: z.string().trim().min(2).max(180),
  country: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(180),
  waterSource: z.string().trim().min(2).max(120),
  landArea: z.number().finite().positive().max(1_000_000),
  areaUnit: z.string().trim().min(1).max(30),
  currency: z.string().trim().min(1).max(40),
  budget: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(),
  notes: z.string().trim().max(1500).optional(),
}).strict();
const resultText = z.union([z.string().trim().min(2).max(1600), z.record(z.string(), z.unknown())]);
const resultSchema = z.object({
  executiveSummary: z.string().trim().min(20).max(1600),
  verdict: z.string().trim().min(2).max(240),
  score: z.number().int().min(0).max(100),
  successProbability: z.number().int().min(0).max(100),
  market: z.object({
    country: z.string().trim().min(2).max(100),
    asOf: z.string().trim().min(4).max(40),
    demand: resultText,
    priceRange: resultText,
    channels: z.union([z.array(z.string().trim().min(2).max(160)).min(1).max(6), z.string().trim().min(2).max(600), z.record(z.string(), z.unknown())]),
    timing: resultText,
    competition: resultText,
    trend: resultText,
    strategy: resultText,
  }).strict(),
  agronomy: z.object({ suitability: resultText, productionEstimate: resultText, waterAdvice: resultText }).strict(),
  finance: z.object({ estimatedCosts: resultText, estimatedRevenue: resultText, breakEven: resultText, assumptions: z.union([z.array(z.string().trim().min(3).max(350)).min(1).max(8), resultText]) }).strict(),
  risks: z.array(z.string().trim().min(5).max(350)).min(2).max(8),
  actions: z.array(z.string().trim().min(5).max(350)).min(3).max(8),
  disclaimer: z.string().trim().min(20).max(600),
}).strict();
const WINDOW_MS = 60_000;
const requests = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) { const now = Date.now(); const item = requests.get(ip); if (!item || item.resetAt < now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; } if (item.count >= 5) return true; item.count += 1; return false; }
const valueLabels: Record<string, string> = { unit: "الوحدة", currency: "العملة", low: "الحد الأدنى", minimum: "الحد الأدنى", high: "الحد الأعلى", maximum: "الحد الأعلى", recommended: "السعر الموصى به", target: "السعر المستهدف", average: "المتوسط", setup: "تكلفة التأسيس", operating: "تكلفة التشغيل", total: "الإجمالي", gross: "الإيراد الإجمالي", net: "الصافي", margin: "الهامش", roi: "العائد على الاستثمار", basis: "أساس التقدير", period: "الفترة", season: "الموسم", annual: "سنوي", monthly: "شهري", notes: "ملاحظات" };
function formatResultValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(formatResultValue).filter(Boolean).join("، ");
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>).map(([key, item]) => `${valueLabels[key.toLowerCase()] || key}: ${formatResultValue(item)}`).join(" · ");
  return "";
}
function formatChannels(value: unknown): string[] {
  const entries = Array.isArray(value) ? value.map(formatResultValue) : typeof value === "string" ? value.split(/[،,;\n]+/) : value && typeof value === "object" ? Object.values(value as Record<string, unknown>).map(formatResultValue) : [];
  return entries.map((item) => item.trim()).filter(Boolean).slice(0, 6);
}
router.post("/economic-feasibility", async (req, res): Promise<void> => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_REQUEST" }); return; }
  if (rateLimited(req.ip || req.socket.remoteAddress || "unknown")) { res.status(429).json({ error: "RATE_LIMITED" }); return; }
  const apiKey = process.env.OPENAI_API_KEY || process.env.PLANT_ADVISOR_API_KEY || process.env.LANDSCAPE_OPENAI_API_KEY;
  if (!apiKey) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
  const accountKey = accountKeyFrom(parsed.data.accountId || parsed.data.guestId);
  if (!accountKey) { res.status(400).json({ error: "ACCOUNT_REQUIRED" }); return; }
  if (!(await hasActiveSubscription(accountKey))) {
    const usage = await consumeFreeUse(accountKey, "feasibility");
    if (!usage.allowed) {
      res.status(402).json({ error: "SUBSCRIPTION_REQUIRED", feature: "feasibility", used: usage.used, limit: usage.limit });
      return;
    }
  }
  const studyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(new Date());
  const prompt = [
    "أنت مستشار جدوى زراعية وخبير أسواق زراعية يعمل باللغة العربية. أنشئ دراسة شاملة وعملية للمشروع من السوق والإنتاج والمال والمخاطر.",
    `تاريخ الدراسة الحالي هو ${studyDate}. استخدم الدولة والمنطقة المذكورتين لبناء قراءة سوق محلية مرتبطة باليوم الحالي، واذكر التاريخ داخل market.asOf.`,
    "هذه دراسة قرار استثماري وليست إجابة إرشادية عامة. خصّص كل نتيجة للمحصول/النشاط، مساحة المشروع ووحدتها، الدولة والمنطقة، العملة، ومصدر المياه الوارد في الطلب. لا تقل للمستخدم اسأل خبيرًا أو تحقق بنفسك ولا تستبدل التحليل بنصائح عامة.",
    "قدّم رقمًا سوقيًا قابلًا للاستخدام: نطاق سعر البيع المحلي بالأرقام والعملة ولكل وحدة بيع مناسبة للمحصول/النشاط (مثل كغ أو صندوق أو شتلة)، واذكر السعر المستهدف الموصى به داخل النطاق وسبب اختياره. اذكر اتجاه الطلب والموسمية والمنافسة في الدولة والمنطقة، وميّز بوضوح بين سعر سوق مرصود وبين تقدير تخطيطي. لا تختلق مصادر أو تدّعي وجود بحث مباشر لم يُجرَ.",
    "حوّل المساحة إلى إنتاج قابل للبيع بدورة/سنة مع توضيح افتراضات الإنتاجية والفواقد. احسب كلفة التأسيس والتشغيل، الإيراد الإجمالي، صافي الربح، سعر التعادل، وهامش الربح بأرقام وعملة المستخدم؛ اتسق حسابيًا بين هذه القيم، واذكر وحدتها وفترتها. لا تكتفِ بعبارات مثل تشمل التكاليف أو يعتمد على الظروف.",
    "احسب successProbability كنسبة تقديرية من 0 إلى 100 وفق عوامل محددة في المشروع والسوق؛ وليست ضمانًا. اجعل score يعكس الجدوى نفسها. قدّم سعرًا مستهدفًا وتوصية مباشرة قابلة للتنفيذ دون طلب معلومات إضافية.",
    "لا تعتمد على حقل كمية محصول؛ قدّر الإنتاج على أساس نوع المشروع والمساحة والممارسات الزراعية المناسبة للدولة، وصرّح بالأرقام والافتراضات التي بُنيت عليها.",
    "أعد JSON فقط دون Markdown وبالمفاتيح التالية حرفيًا: executiveSummary, verdict, score, successProbability, market{country,asOf,demand,priceRange,channels,timing,competition,trend,strategy}, agronomy{suitability,productionEstimate,waterAdvice}, finance{estimatedCosts,estimatedRevenue,breakEven,assumptions}, risks, actions, disclaimer.",
    "اكتب بالعربية وباختصار مفيد، لكن اجعل الحقول السوقية والمالية محددة رقميًا لا عامة. أدرج أساس السعر وفترة التقدير ضمن priceRange أو assumptions، و3 إلى 5 نقاط عملية مرتبة. لا تطلب من المستخدم إجراء البحث بدلًا عنك. وضّح فقط حدود دقة أي رقم لا يستند إلى نشرة أسعار حية، من دون إسقاط قيمة الدراسة.",
    `بيانات صاحب المشروع: ${JSON.stringify({ projectType: parsed.data.projectType, country: parsed.data.country, location: parsed.data.location, waterSource: parsed.data.waterSource, landArea: parsed.data.landArea, areaUnit: parsed.data.areaUnit, currency: parsed.data.currency, budget: parsed.data.budget, notes: parsed.data.notes })}`,
  ].join("\n");
  try {
    const directBaseUrl = process.env.OPENAI_DIRECT_BASE_URL || (apiKey.startsWith("sk-") ? "https://api.openai.com/v1" : undefined);
    const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 1, ...(directBaseUrl ? { baseURL: directBaseUrl } : {}) });
    const completion = await client.chat.completions.create({ model: process.env.OPENAI_MODEL || "gpt-6-luna", max_completion_tokens: 4096, messages: [{ role: "system", content: prompt }, { role: "user", content: "حلّل مشروعي الآن وأعد الدراسة الشاملة." }] });
    const content = completion.choices?.[0]?.message?.content?.trim();
    if (!content) {
      const providerError = "error" in completion ? String((completion as { error?: unknown }).error).slice(0, 240) : "empty response";
      req.log.error({ providerError }, "Economic feasibility AI returned no content");
      res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" });
      return;
    }
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    let decoded: unknown; try { decoded = JSON.parse(cleaned); } catch { req.log.warn("Economic feasibility AI returned non-JSON"); res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" }); return; }
    const result = resultSchema.safeParse(decoded);
    if (!result.success) { req.log.warn({ issues: result.error.issues.slice(0, 4) }, "Economic feasibility AI response failed schema validation"); res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" }); return; }
    const normalized = { ...result.data, market: { ...result.data.market, demand: formatResultValue(result.data.market.demand), priceRange: formatResultValue(result.data.market.priceRange), channels: formatChannels(result.data.market.channels), timing: formatResultValue(result.data.market.timing), competition: formatResultValue(result.data.market.competition), trend: formatResultValue(result.data.market.trend), strategy: formatResultValue(result.data.market.strategy) }, agronomy: { suitability: formatResultValue(result.data.agronomy.suitability), productionEstimate: formatResultValue(result.data.agronomy.productionEstimate), waterAdvice: formatResultValue(result.data.agronomy.waterAdvice) }, finance: { ...result.data.finance, estimatedCosts: formatResultValue(result.data.finance.estimatedCosts), estimatedRevenue: formatResultValue(result.data.finance.estimatedRevenue), breakEven: formatResultValue(result.data.finance.breakEven), assumptions: formatChannels(result.data.finance.assumptions) } };
    const hasNumericBasis = [normalized.market.priceRange, normalized.agronomy.productionEstimate, normalized.finance.estimatedCosts, normalized.finance.estimatedRevenue, normalized.finance.breakEven].every((value) => /[0-9٠-٩]/.test(value));
    if (!hasNumericBasis) { req.log.warn("Economic feasibility AI response lacked required numeric market/financial estimates"); res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" }); return; }
    const verdict = normalized.successProbability >= 70 ? "مناسب" : normalized.successProbability >= 45 ? "مناسب بشروط" : "يحتاج دراسة ميدانية";
    res.json({ result: { ...normalized, verdict } });
  } catch (error) {
    req.log.error({ requestId: req.id, errorName: error instanceof Error ? error.name : "unknown" }, "Economic feasibility AI request failed");
    res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" });
  }
});
export default router;
