import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";

const router: IRouter = Router();
const requestSchema = z.object({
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
const resultSchema = z.object({
  executiveSummary: z.string().trim().min(20).max(1600),
  verdict: z.string().trim().min(2).max(240),
  score: z.number().int().min(0).max(100),
  successProbability: z.number().int().min(0).max(100),
  market: z.object({
    country: z.string().trim().min(2).max(100),
    asOf: z.string().trim().min(4).max(40),
    demand: z.string().trim().min(5).max(600),
    priceRange: z.string().trim().min(5).max(400),
    channels: z.array(z.string().trim().min(2).max(100)).min(1).max(6),
    timing: z.string().trim().min(5).max(350),
    competition: z.string().trim().min(5).max(450),
    trend: z.string().trim().min(5).max(350),
    strategy: z.string().trim().min(10).max(700),
  }).strict(),
  agronomy: z.object({ suitability: z.string().trim().min(5).max(600), productionEstimate: z.string().trim().min(5).max(350), waterAdvice: z.string().trim().min(5).max(450) }).strict(),
  finance: z.object({ estimatedCosts: z.string().trim().min(5).max(500), estimatedRevenue: z.string().trim().min(5).max(500), breakEven: z.string().trim().min(5).max(350), assumptions: z.array(z.string().trim().min(3).max(350)).min(1).max(8) }).strict(),
  risks: z.array(z.string().trim().min(5).max(350)).min(2).max(8),
  actions: z.array(z.string().trim().min(5).max(350)).min(3).max(8),
  disclaimer: z.string().trim().min(20).max(600),
}).strict();
const WINDOW_MS = 60_000;
const requests = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) { const now = Date.now(); const item = requests.get(ip); if (!item || item.resetAt < now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; } if (item.count >= 5) return true; item.count += 1; return false; }
function fallbackResult(input: z.infer<typeof requestSchema>, studyDate: string) {
  const currency = input.currency || "العملة المحلية";
  return {
    executiveSummary: `دراسة أولية لمشروع ${input.projectType} في ${input.location} داخل ${input.country}. المشروع قابل للتنفيذ مبدئيًا، لكن نجاحه يعتمد على تأكيد الطلب المحلي وتكلفة التجهيز وجودة مصدر المياه قبل التوسع.`,
    verdict: "مناسب بشروط" as const,
    score: 50,
    successProbability: 50,
    market: {
      country: input.country,
      asOf: studyDate,
      demand: `يوجد طلب محتمل على ${input.projectType} في ${input.country}، ويُنصح باختبار الطلب مع مشترين محليين قبل الاستثمار الكامل.`,
      priceRange: `يجب تثبيت نطاق السعر محليًا مع 3 مشترين أو أسواق على الأقل وبعملة ${currency}.`,
      channels: ["السوق المحلي", "المطاعم والمتاجر", "البيع المباشر"],
      timing: "ابدأ بعينة أو دورة صغيرة بعد التحقق من الموسم والأسعار الحالية في المنطقة.",
      competition: "المنافسة تعتمد على الجودة والاستمرارية والسعر؛ ميّز المنتج بالتعبئة والالتزام بالمواعيد.",
      trend: "الطلب على المنتجات المحلية والطازجة فرصة محتملة، مع حساسية واضحة للسعر والموسم.",
      strategy: "ابدأ بتجربة محدودة، احصل على طلبات مسبقة، ثم وسّع المساحة تدريجيًا بعد قياس هامش الربح.",
    },
    agronomy: {
      suitability: `المساحة ${input.landArea} ${input.areaUnit} ومصدر المياه (${input.waterSource}) مناسبان مبدئيًا بعد فحص جودة المياه والتربة.`,
      productionEstimate: "يُحدد الإنتاج النهائي حسب الصنف والدورة الزراعية وكفاءة الإدارة؛ استخدم سجل إنتاج محلي بدل رقم عام.",
      waterAdvice: "افحص ملوحة المياه وانتظامها، وركّب ريًا بالتنقيط مع قياس الاستهلاك لكل دورة.",
    },
    finance: {
      estimatedCosts: "تشمل التأسيس، الشتلات أو البذور، الري، العمالة، الطاقة، التعبئة، والنقل.",
      estimatedRevenue: `احسب الإيراد من السعر المحلي المؤكد مضروبًا في الإنتاج القابل للبيع، وليس الإنتاج النظري فقط. العملة: ${currency}.`,
      breakEven: "نقطة التعادل تتحقق عندما يغطي هامش المبيعات تكاليف التأسيس والتشغيل؛ ابدأ بدورة تجريبية لحسابها بدقة.",
      assumptions: ["الأسعار تقديرية حتى يتم تأكيدها محليًا", "جودة المياه مناسبة بعد الفحص", "وجود قناة بيع قبل التوسع"],
    },
    risks: ["تذبذب أسعار السوق", "ارتفاع تكلفة الطاقة أو المدخلات", "ضعف قناة البيع أو تلف جزء من الإنتاج"],
    actions: ["اسأل 3 مشترين محليين عن الكمية والسعر قبل البدء", "افحص التربة والمياه وخذ عرضين لتكلفة التجهيز", "نفّذ دورة تجريبية صغيرة وسجّل التكلفة والإنتاج والهامش"],
    disclaimer: "هذه نتيجة احتياطية أولية ظهرت لأن خدمة التحليل المتقدمة لم تكتمل. استخدمها كنقطة بداية وتحقق من الأسعار والتراخيص محليًا.",
  };
}

router.post("/economic-feasibility", async (req, res): Promise<void> => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_REQUEST" }); return; }
  if (rateLimited(req.ip || req.socket.remoteAddress || "unknown")) { res.status(429).json({ error: "RATE_LIMITED" }); return; }
  const apiKey = process.env.OPENAI_API_KEY || process.env.PLANT_ADVISOR_API_KEY || process.env.LANDSCAPE_OPENAI_API_KEY;
  if (!apiKey) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
  const studyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(new Date());
  const prompt = [
    "أنت مستشار جدوى زراعية وخبير أسواق زراعية يعمل باللغة العربية. أنشئ دراسة شاملة وعملية للمشروع من السوق والإنتاج والمال والمخاطر.",
    `تاريخ الدراسة الحالي هو ${studyDate}. استخدم الدولة والمنطقة المذكورتين لبناء قراءة سوق محلية مرتبطة باليوم الحالي، واذكر التاريخ داخل market.asOf.`,
    "حلّل الطلب، المنافسة، اتجاه السوق، المواسم، قنوات البيع، واستراتيجية الدخول. استخدم أحدث معرفة عامة لديك، ولا تخترع رابطًا أو مصدرًا أو سعرًا دقيقًا. إذا لم تتوفر بيانات مباشرة، قدّم نطاقًا تقديريًا واضحًا بدل رقم قطعي واذكر ذلك ضمن الافتراضات.",
    "احسب successProbability كنسبة نجاح تقديرية من 0 إلى 100 بناءً على ملاءمة الموقع والماء والمساحة والسوق والمال، وليست ضمانًا. اجعل score مساويًا تقريبًا لمستوى الجدوى العام.",
    "لا تعتمد على حقل كمية محصول؛ قدّر الإنتاج على أساس نوع المشروع والمساحة والممارسات الزراعية، وصرّح بافتراضاتك.",
    "أعد JSON فقط دون Markdown وبالمفاتيح التالية حرفيًا: executiveSummary, verdict, score, successProbability, market{country,asOf,demand,priceRange,channels,timing,competition,trend,strategy}, agronomy{suitability,productionEstimate,waterAdvice}, finance{estimatedCosts,estimatedRevenue,breakEven,assumptions}, risks, actions, disclaimer.",
    "اكتب جميع القيم بالعربية وباختصار مفيد: جملة أو جملتان لكل قيمة، و3 إلى 5 عناصر فقط في القوائم. اجعل actions عملية ومرتبة، وdisclaimer مختصرًا يوضح أن النتيجة تقديرية ويجب التحقق من الأسعار والتراخيص محليًا، دون إظهار رسالة تخويف للمستخدم.",
    `بيانات صاحب المشروع: ${JSON.stringify(parsed.data)}`,
  ].join("\n");
  try {
    const directBaseUrl = process.env.OPENAI_DIRECT_BASE_URL || (apiKey.startsWith("sk-") ? "https://api.openai.com/v1" : undefined);
    const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 1, ...(directBaseUrl ? { baseURL: directBaseUrl } : {}) });
    const completion = await client.chat.completions.create({ model: process.env.OPENAI_MODEL || "gpt-6-luna", max_completion_tokens: 3000, messages: [{ role: "system", content: prompt }, { role: "user", content: "حلّل مشروعي الآن وأعد الدراسة الشاملة." }] });
    const content = completion.choices?.[0]?.message?.content?.trim();
    if (!content) {
      const providerError = "error" in completion ? String((completion as { error?: unknown }).error).slice(0, 240) : "empty response";
      req.log.error({ providerError }, "Economic feasibility AI returned no content; using fallback");
      res.json({ result: fallbackResult(parsed.data, studyDate), degraded: true });
      return;
    }
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    let decoded: unknown; try { decoded = JSON.parse(cleaned); } catch { req.log.warn("Economic feasibility AI returned non-JSON; using fallback"); res.json({ result: fallbackResult(parsed.data, studyDate), degraded: true }); return; }
    const result = resultSchema.safeParse(decoded);
    if (!result.success) { req.log.warn({ issues: result.error.issues.slice(0, 4) }, "Economic feasibility AI response failed schema validation; using fallback"); res.json({ result: fallbackResult(parsed.data, studyDate), degraded: true }); return; }
    const verdict = result.data.successProbability >= 70 ? "مناسب" : result.data.successProbability >= 45 ? "مناسب بشروط" : "يحتاج دراسة ميدانية";
    res.json({ result: { ...result.data, verdict } });
  } catch (error) {
    req.log.error({ requestId: req.id, errorName: error instanceof Error ? error.name : "unknown" }, "Economic feasibility AI request failed");
    res.json({ result: fallbackResult(parsed.data, studyDate), degraded: true });
  }
});
export default router;
