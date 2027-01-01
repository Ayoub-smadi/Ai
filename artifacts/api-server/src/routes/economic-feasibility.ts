import { Router, type IRouter } from "express";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";
import { accountKeyFrom, consumeFreeUse, hasActiveSubscription } from "../lib/ai-entitlements";
import { createPlatformAiClient, isPlatformAiConfigured, platformAiMaxTokens, platformAiModel } from "../lib/platform-ai";

import { getAdminUser } from "../lib/admin-access";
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
  // Real user-provided financial inputs. Nothing here is invented by the AI.
  initialInvestment: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(),
  annualOperatingCost: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(),
  expectedProduction: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(),
  productionUnit: z.string().trim().min(1).max(40).optional(),
  productionPeriod: z.string().trim().min(1).max(40).optional(),
  salePrice: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(),
  projectLifeYears: z.number().int().min(1).max(50).optional(),
  discountRatePercent: z.number().finite().min(0).max(60).nullable().optional(),
}).strict();

const aiResultSchema = z.object({
  executiveSummary: z.string().trim().min(20).max(1800),
  market: z.object({
    country: z.string().trim().min(2).max(100),
    asOf: z.string().trim().min(4).max(40),
    demand: z.string().trim().min(2).max(1200),
    priceBasis: z.string().trim().min(2).max(800),
    priceConfidence: z.enum(["عالية", "متوسطة", "منخفضة", "غير متوفرة"]),
    channels: z.array(z.string().trim().min(2).max(200)).min(1).max(6),
    timing: z.string().trim().min(2).max(1200),
    competition: z.string().trim().min(2).max(1200),
    trend: z.string().trim().min(2).max(1200),
    strategy: z.string().trim().min(2).max(1200),
  }).strict(),
  agronomy: z.object({
    suitability: z.string().trim().min(2).max(1400),
    waterAdvice: z.string().trim().min(2).max(1200),
    seasonNotes: z.string().trim().min(2).max(1200),
  }).strict(),
  risks: z.array(z.string().trim().min(5).max(400)).min(2).max(8),
  actions: z.array(z.string().trim().min(5).max(400)).min(3).max(8),
  disclaimer: z.string().trim().min(20).max(700),
}).strict();

const WINDOW_MS = 60_000;
const requests = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) { const now = Date.now(); const item = requests.get(ip); if (!item || item.resetAt < now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; } if (item.count >= 5) return true; item.count += 1; return false; }

type FinanceInput = z.infer<typeof requestSchema>;

function npvAt(rate: number, initial: number, annualNet: number, years: number): number {
  let total = -initial;
  for (let y = 1; y <= years; y++) total += annualNet / Math.pow(1 + rate, y);
  return total;
}

function irrPercent(initial: number, annualNet: number, years: number): number | null {
  if (initial <= 0 || annualNet <= 0) return null;
  let lo = -0.9, hi = 10;
  const flo = npvAt(lo, initial, annualNet, years);
  const fhi = npvAt(hi, initial, annualNet, years);
  if (flo < 0 || fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npvAt(mid, initial, annualNet, years) > 0) lo = mid; else hi = mid;
  }
  return Math.round(((lo + hi) / 2) * 10000) / 100;
}

function round2(v: number | null): number | null { return v === null ? null : Math.round(v * 100) / 100; }

function computeFinance(data: FinanceInput) {
  const life = data.projectLifeYears ?? 5;
  const discountInput = data.discountRatePercent ?? null;
  const discountRate = discountInput ?? 10; // transparent default, user-overridable, listed in assumptions
  const currency = data.currency;
  const unit = data.productionUnit || "وحدة";
  const period = data.productionPeriod || "سنة";

  const missingFields: string[] = [];
  if (data.initialInvestment === null || data.initialInvestment === undefined) missingFields.push("تكلفة الاستثمار الأولي (التأسيس)");
  if (data.annualOperatingCost === null || data.annualOperatingCost === undefined) missingFields.push("تكلفة التشغيل السنوية");
  if (data.expectedProduction === null || data.expectedProduction === undefined) missingFields.push("الإنتاج المتوقع");
  if (data.salePrice === null || data.salePrice === undefined) missingFields.push("سعر بيع الوحدة المتوقع");

  const isComplete = missingFields.length === 0;
  const totalInputs = 4;
  const completenessPercent = Math.round(((totalInputs - missingFields.length) / totalInputs) * 100);

  const assumptions: string[] = [
    `كل الأرقام المالية محسوبة من البيانات التي أدخلتها أنت، وليست تقديرات من الذكاء الاصطناعي.`,
    `فترة المشروع المحسوبة: ${life} سنة. الإنتاج وسعر البيع وتكلفة التشغيل مُدخلة على أساس: ${period}.`,
    discountInput === null
      ? `معدل الخصم الافتراضي لصافي القيمة الحالية (NPV) هو 10% لأنه لم يُدخل معدل خصم — غيّره من الحقل المخصص وستتغير النتيجة.`
      : `معدل الخصم المستخدم في NPV هو ${discountRate}% كما أدخلته.`,
    `التدفق السنوي ثابت عبر سنوات المشروع في هذا النموذج (لا افتراض نمو أو تضخم) — عدّل الإنتاج أو السعر أو التكلفة لترى أثره فورًا في السيناريوهات.`,
  ];

  if (!isComplete) {
    return {
      isComplete: false, missingFields, completenessPercent, currency, productionUnit: unit, productionPeriod: period,
      lifeYears: life, discountRatePercent: discountRate,
      annualRevenue: null, annualNetCashFlow: null, grossMarginPercent: null,
      paybackYears: null, breakEvenPrice: null, breakEvenQuantity: null,
      npv: null, irrPercent: null, totalRevenueOverLife: null, totalNetOverLife: null,
      score: 0, verdict: "غير مكتمل — أكمل البيانات المالية",
      cashFlow: [] as Array<{ year: number; net: number; cumulative: number }>,
      scenarios: [] as Array<{ name: string; annualRevenue: number | null; annualNet: number | null; paybackYears: number | null; npv: number | null }>,
      assumptions,
    };
  }

  const initial = data.initialInvestment as number;
  const opex = data.annualOperatingCost as number;
  const production = data.expectedProduction as number;
  const price = data.salePrice as number;
  const r = discountRate / 100;

  const scenarioCalc = (prod: number, pr: number, cost: number) => {
    const revenue = prod * pr;
    const net = revenue - cost;
    return {
      annualRevenue: round2(revenue),
      annualNet: round2(net),
      paybackYears: net > 0 ? round2(initial / net) : null,
      npv: round2(npvAt(r, initial, net, life)),
    };
  };

  const base = scenarioCalc(production, price, opex);
  const annualRevenue = production * price;
  const annualNet = annualRevenue - opex;
  const margin = annualRevenue > 0 ? (annualNet / annualRevenue) * 100 : null;
  const payback = annualNet > 0 ? initial / annualNet : null;
  const npv = npvAt(r, initial, annualNet, life);
  const irr = irrPercent(initial, annualNet, life);

  const cashFlow: Array<{ year: number; net: number; cumulative: number }> = [];
  let cumulative = -initial;
  cashFlow.push({ year: 0, net: round2(-initial) as number, cumulative: round2(cumulative) as number });
  for (let y = 1; y <= life; y++) {
    cumulative += annualNet;
    cashFlow.push({ year: y, net: round2(annualNet) as number, cumulative: round2(cumulative) as number });
  }

  const scenarios = [
    { name: "متشائم (إنتاج ‎-20%، سعر ‎-10%، تكلفة +20%)", ...scenarioCalc(production * 0.8, price * 0.9, opex * 1.2) },
    { name: "الأساسي (أرقامك كما أدخلتها)", ...base },
    { name: "متفائل (إنتاج +20%، سعر +10%، تكلفة ‎-10%)", ...scenarioCalc(production * 1.2, price * 1.1, opex * 0.9) },
  ];

  // Deterministic score from the user's own numbers only.
  let score = 0;
  if (npv > 0) score += 40;
  if (irr !== null && irr > discountRate) score += 25;
  if (margin !== null && margin > 20) score += 15; else if (margin !== null && margin > 0) score += 7;
  if (payback !== null && life > 0 && payback <= life * 0.5) score += 20; else if (payback !== null && payback <= life) score += 10;
  score = Math.min(100, score);

  const verdict = annualNet <= 0
    ? "غير مناسب بالأرقام الحالية"
    : npv > 0 && payback !== null && payback <= life * 0.6
      ? "مناسب اقتصاديًا بناءً على أرقامك"
      : "مناسب بشروط — راجع السيناريو المتشائم قبل التنفيذ";

  return {
    isComplete: true, missingFields, completenessPercent, currency, productionUnit: unit, productionPeriod: period,
    lifeYears: life, discountRatePercent: discountRate,
    annualRevenue: round2(annualRevenue), annualNetCashFlow: round2(annualNet),
    grossMarginPercent: margin === null ? null : round2(margin),
    paybackYears: payback === null ? null : round2(payback),
    breakEvenPrice: production > 0 ? round2(opex / production) : null,
    breakEvenQuantity: price > 0 ? round2(opex / price) : null,
    npv: round2(npv), irrPercent: irr,
    totalRevenueOverLife: round2(annualRevenue * life),
    totalNetOverLife: round2(annualNet * life - initial),
    score, verdict,
    cashFlow, scenarios, assumptions,
  };
}

router.post("/economic-feasibility", async (req, res): Promise<void> => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_REQUEST" }); return; }
  if (rateLimited(req.ip || req.socket.remoteAddress || "unknown")) { res.status(429).json({ error: "RATE_LIMITED" }); return; }
  if (!isPlatformAiConfigured()) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
  const adminUser = await getAdminUser(req);
  if (!adminUser) {
    const accountKey = accountKeyFrom(parsed.data.accountId || parsed.data.guestId);
    if (!accountKey) { res.status(400).json({ error: "ACCOUNT_REQUIRED" }); return; }
    if (!(await hasActiveSubscription(accountKey))) {
      const usage = await consumeFreeUse(accountKey, "feasibility");
      if (!usage.allowed) {
        res.status(402).json({ error: "SUBSCRIPTION_REQUIRED", feature: "feasibility", used: usage.used, limit: usage.limit });
        return;
      }
    }
  }

  // Financial numbers are computed here, deterministically, from user inputs only.
  const finance = computeFinance(parsed.data);
  const studyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(new Date());
  const hasSalePrice = parsed.data.salePrice !== null && parsed.data.salePrice !== undefined;

  const prompt = [
    "أنت مستشار جدوى زراعية وخبير أسواق. مهمتك كتابة التحليل النوعي فقط (السوق، الملاءمة الزراعية، المخاطر، الخطوات). الأرقام المالية تُحسب تلقائيًا من بيانات المستخدم ولا تكتب أنت أي رقم تكلفة أو إيراد أو سعر بيع من عندك.",
    `تاريخ الدراسة ${studyDate}. الدولة: ${parsed.data.country}، المنطقة: ${parsed.data.location}، نوع المشروع: ${parsed.data.projectType}، مصدر المياه: ${parsed.data.waterSource}، المساحة: ${parsed.data.landArea} ${parsed.data.areaUnit}، العملة: ${parsed.data.currency}.`,
    hasSalePrice
      ? `سعر البيع الذي أدخله المستخدم هو ${parsed.data.salePrice} ${parsed.data.currency} لكل ${parsed.data.productionUnit || "وحدة"}. في priceBasis اذكر هذا السعر كما هو وبيّن إن كان واقعيًا مقارنة بمعرفتك العامة بالسوق، مع درجة ثقة priceConfidence (عالية/متوسطة/منخفضة). لا تخترع نطاق سعر بديلًا كحقيقة؛ إن ذكرت نطاقًا عامًا فاذكر صراحة أنه مؤشر عام منخفض الدقة ويحتاج تحققًا من أسعار السوق اليوم، وحدّد أساسه.`
      : `المستخدم لم يدخل سعر بيع. في priceBasis اكتب صراحة: لم يُدخل سعر بيع، لذلك لا توجد أسعار في هذه الدراسة. واجعل priceConfidence = "غير متوفرة". ممنوع اختراع أي سعر أو نطاق سعري.`,
    "لا تختلق مصادر أو أسعارًا حية أو إحصاءات دقيقة لا تملكها. ميّز دائمًا بين المعلومة العامة والتحليل الخاص بهذا المشروع. لا تطلب من المستخدم أن يسأل خبيرًا بدلًا عن التحليل، لكن اذكر حدود دقة التحليل النوعي بصراحة داخل disclaimer.",
    `الأرقام المالية المحسوبة من بيانات المستخدم (للاستخدام في الملخص التنفيذي فقط، لا تغيّرها ولا تضف أرقامًا أخرى): ${JSON.stringify({ isComplete: finance.isComplete, missingFields: finance.missingFields, annualRevenue: finance.annualRevenue, annualNetCashFlow: finance.annualNetCashFlow, npv: finance.npv, irrPercent: finance.irrPercent, paybackYears: finance.paybackYears, verdict: finance.verdict })}`,
    "أعد JSON فقط دون Markdown بالمفاتيح التالية حرفيًا: executiveSummary, market{country,asOf,demand,priceBasis,priceConfidence,channels,timing,competition,trend,strategy}, agronomy{suitability,waterAdvice,seasonNotes}, risks, actions, disclaimer.",
    "اكتب بالعربية. اجعل executiveSummary مربوطًا بالأرقام المحسوبة المرفقة إن اكتملت، أو صريحًا بأن البيانات المالية ناقصة وتحديدًا ما ينقص. رتّب actions خطوات عملية مرتبة (3 إلى 5).",
    `ملاحظات المستخدم: ${parsed.data.notes || "لا يوجد"}. الميزانية المذكورة: ${parsed.data.budget ?? "غير مذكورة"}.`,
  ].join("\n");

  try {
    const client = createPlatformAiClient();
    if (!client) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
    const completion = await client.chat.completions.create({ model: platformAiModel(), max_completion_tokens: platformAiMaxTokens(), messages: [{ role: "system", content: prompt }, { role: "user", content: "اكتب التحليل النوعي للدراسة الآن وأعد JSON فقط." }] });
    const content = completion.choices?.[0]?.message?.content?.trim();
    if (!content) {
      const providerError = "error" in completion ? String((completion as { error?: unknown }).error).slice(0, 240) : "empty response";
      req.log.error({ providerError }, "Economic feasibility AI returned no content");
      res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" });
      return;
    }
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    let decoded: unknown; try { decoded = JSON.parse(cleaned); } catch { req.log.warn("Economic feasibility AI returned non-JSON"); res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" }); return; }
    const result = aiResultSchema.safeParse(decoded);
    if (!result.success) { req.log.warn({ issues: result.error.issues.slice(0, 4) }, "Economic feasibility AI response failed schema validation"); res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" }); return; }
    res.json({ result: { ...result.data, finance } });
  } catch (error) {
    req.log.error({ requestId: req.id, errorName: error instanceof Error ? error.name : "unknown" }, "Economic feasibility AI request failed");
    res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" });
  }
});
export default router;
