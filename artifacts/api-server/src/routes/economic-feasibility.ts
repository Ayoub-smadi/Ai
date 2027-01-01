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
}).strict();

const proposedFinanceSchema = z.object({
  initialInvestment: z.number().finite().nonnegative().max(1_000_000_000),
  annualOperatingCost: z.number().finite().nonnegative().max(1_000_000_000),
  expectedProduction: z.number().finite().positive().max(1_000_000_000),
  productionUnit: z.string().trim().min(1).max(40),
  productionPeriod: z.string().trim().min(1).max(40),
  salePrice: z.number().finite().nonnegative().max(1_000_000_000),
  projectLifeYears: z.number().int().min(1).max(50),
  discountRatePercent: z.number().finite().min(0).max(60),
  basis: z.string().trim().min(10).max(1500),
  confidence: z.enum(["عالية", "متوسطة", "منخفضة"]),
  rationale: z.string().trim().min(10).max(1500),
}).strict();

const aiResultSchema = z.object({
  executiveSummary: z.string().trim().min(20).max(1800),
  market: z.object({
    country: z.string().trim().min(2).max(100),
    asOf: z.string().trim().min(4).max(40),
    demand: z.string().trim().min(2).max(1200),
    priceBasis: z.string().trim().min(2).max(1000),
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
  proposedFinance: proposedFinanceSchema,
  risks: z.array(z.string().trim().min(5).max(400)).min(2).max(8),
  actions: z.array(z.string().trim().min(5).max(400)).min(3).max(8),
  disclaimer: z.string().trim().min(20).max(700),
}).strict();

const WINDOW_MS = 60_000;
const requests = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) { const now = Date.now(); const item = requests.get(ip); if (!item || item.resetAt < now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; } if (item.count >= 5) return true; item.count += 1; return false; }

type ProposedFinance = z.infer<typeof proposedFinanceSchema>;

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

// All derived figures are computed here deterministically from the proposed model.
function computeFinance(proposed: ProposedFinance, currency: string) {
  const life = proposed.projectLifeYears;
  const discountRate = proposed.discountRatePercent;
  const r = discountRate / 100;
  const initial = proposed.initialInvestment;
  const opex = proposed.annualOperatingCost;
  const production = proposed.expectedProduction;
  const price = proposed.salePrice;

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
    { name: "الأساسي (النموذج المقترح)", ...base },
    { name: "متفائل (إنتاج +20%، سعر +10%، تكلفة ‎-10%)", ...scenarioCalc(production * 1.2, price * 1.1, opex * 0.9) },
  ];

  let score = 0;
  if (npv > 0) score += 40;
  if (irr !== null && irr > discountRate) score += 25;
  if (margin !== null && margin > 20) score += 15; else if (margin !== null && margin > 0) score += 7;
  if (payback !== null && life > 0 && payback <= life * 0.5) score += 20; else if (payback !== null && payback <= life) score += 10;
  score = Math.min(100, score);

  const verdict = annualNet <= 0
    ? "غير مناسب بالنموذج المقترح"
    : npv > 0 && payback !== null && payback <= life * 0.6
      ? "مناسب اقتصاديًا بالنموذج المقترح"
      : "مناسب بشروط — راجع السيناريو المتشائم قبل التنفيذ";

  const assumptions: string[] = [
    `النموذج المالي كاملًا مقترح من النظام بناءً على نوع مشروعك ومساحتك (${life} سنة عمر مشروع، إنتاج ${production} ${proposed.productionUnit} لكل ${proposed.productionPeriod} بسعر بيع ${price} ${currency} للوحدة).`,
    `أساس الأرقام المقترحة: ${proposed.basis}`,
    `درجة ثقة النموذج المقترح: ${proposed.confidence}. الأرقام المقترحة نقاط بداية واقعية للدراسة، وتُحسم نهائيًا بعروض أسعار ومشترٍ فعلي قبل التنفيذ.`,
    `معدل الخصم المستخدم في NPV هو ${discountRate}% كما اقترحه النموذج. التدفق السنوي ثابت عبر سنوات المشروع في هذا النموذج (لا افتراض نمو أو تضخم)، والسيناريوهات الثلاثة توضح أثر تغيّر الإنتاج والسعر والتكلفة.`,
  ];

  return {
    source: "النموذج المقترح من النظام",
    initialInvestment: round2(initial),
    annualOperatingCost: round2(opex),
    expectedProduction: round2(production),
    salePrice: round2(price),
    productionUnit: proposed.productionUnit,
    productionPeriod: proposed.productionPeriod,
    basis: proposed.basis,
    confidence: proposed.confidence,
    rationale: proposed.rationale,
    currency,
    lifeYears: life,
    discountRatePercent: discountRate,
    annualRevenue: round2(annualRevenue),
    annualNetCashFlow: round2(annualNet),
    grossMarginPercent: margin === null ? null : round2(margin),
    paybackYears: payback === null ? null : round2(payback),
    breakEvenPrice: production > 0 ? round2(opex / production) : null,
    breakEvenQuantity: price > 0 ? round2(opex / price) : null,
    npv: round2(npv),
    irrPercent: irr,
    totalRevenueOverLife: round2(annualRevenue * life),
    totalNetOverLife: round2(annualNet * life - initial),
    score,
    verdict,
    cashFlow,
    scenarios,
    assumptions,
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

  const studyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(new Date());
  const budgetText = parsed.data.budget !== null && parsed.data.budget !== undefined
    ? `ميزانية المستخدم المعلنة: ${parsed.data.budget} ${parsed.data.currency}. يجب أن يقترح النموذج الاستثمار الأولي ضمن هذه الميزانية إن أمكن دون الإخلال بالواقعية؛ وإن كان الحد الأدنى الواقعي للمشروع بهذه المساحة يتجاوز الميزانية فصرّح بذلك في rationale واقترح أصغر نطاق ممكن ضمن الميزانية أو اذكر الفجوة بوضوح.`
    : `لم يذكر المستخدم ميزانية. اقترح النموذج الأنسب اقتصاديًا للمساحة ونوع المشروع في الدولة.`;

  const prompt = [
    "أنت مستشار جدوى زراعية وخبير أسواق يعمل بالعربية. وظيفتك: اقتراح أفضل نموذج مالي واقعي ومحافظ لهذا المشروع بالذات، ثم كتابة دراسة سوق وملاءمة زراعية ومخاطر وخطوات مرتبطة بهذا النموذج. النموذج المقترح هو نقطة البداية التي سيبني عليها النظام حسابات NPV وIRR وفترة الاسترداد والتعادل تلقائيًا، لذلك يجب أن تكون أرقامه متسقة داخليًا وقابلة للحساب.",
    `تاريخ الدراسة ${studyDate}. الدولة: ${parsed.data.country}، المنطقة: ${parsed.data.location}، نوع المشروع: ${parsed.data.projectType}، مصدر المياه: ${parsed.data.waterSource}، المساحة: ${parsed.data.landArea} ${parsed.data.areaUnit}، العملة: ${parsed.data.currency}. ${budgetText}`,
    "في proposedFinance اقترح بالعملة المذكورة وبالأرقام فقط: initialInvestment (تكلفة التأسيس الكاملة للمشروع بهذه المساحة)، annualOperatingCost (تشغيل سنة كاملة: بذور/شتلات، أسمدة، وقود/كهرباء، عمالة، صيانة، تسويق ونقل)، expectedProduction مع productionUnit وproductionPeriod (إنتاج قابل للبيع سنويًا بافتراضات إنتاجية متحفظة واقعية لهذا المحصول والمنطقة والمساحة)، salePrice (سعر بيع الوحدة الواحدة في سوق الدولة)، projectLifeYears، discountRatePercent (معدل خصم مناسب لمخاطر الدولة والنشاط).",
    "اختر أفضل نموذج: وازن بين واقعية الإنتاجية في المنطقة، وتكلفة التأسيس والتشغيل في الدولة، وسعر البيع المحلي، وحجم المساحة. لا تبالغ في الإنتاج أو السعر ولا تقلل التكاليف لتجميل النتيجة. إن كان النموذج الواقعي يخسر فاقترحه كما هو واشرح في rationale كيف يمكن تحسينه (محصول بديل، مساحة أصغر، بيع مباشر...).",
    "في basis اذكر أساس كل رقم مقترح باختصار (من أين جاء تقدير التأسيس والتشغيل والإنتاج والسعر، وما الافتراضات). في confidence حدّد ثقتك بالنموذج ككل. في rationale اشرح لماذا هذا النموذج هو الأنسب لهذا المشروع والمساحة والدولة، وأثر الميزانية إن وجدت.",
    "في market.priceBasis اذكر سعر البيع المقترح نفسه وأساسه ودرجة ثقته. لا تختلق مصادر حية أو إحصاءات دقيقة لا تملكها، وميّز بين المؤشر العام والرقم المقترح للدراسة.",
    "أعد JSON فقط دون Markdown بالمفاتيح التالية حرفيًا: executiveSummary, market{country,asOf,demand,priceBasis,priceConfidence,channels,timing,competition,trend,strategy}, agronomy{suitability,waterAdvice,seasonNotes}, proposedFinance{initialInvestment,annualOperatingCost,expectedProduction,productionUnit,productionPeriod,salePrice,projectLifeYears,discountRatePercent,basis,confidence,rationale}, risks, actions, disclaimer.",
    "اكتب بالعربية. اجعل executiveSummary مربوطًا بالنموذج المقترح وبحكم الجدوى المتوقع منه دون اختراع أرقام نتائج إضافية (النظام سيحسب الصافي والاسترداد وNPV وIRR). رتّب actions خطوات عملية (3 إلى 5).",
    `ملاحظات المستخدم: ${parsed.data.notes || "لا يوجد"}.`,
  ].join("\n");

  try {
    const client = createPlatformAiClient();
    if (!client) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
    const completion = await client.chat.completions.create({ model: platformAiModel(), max_completion_tokens: platformAiMaxTokens(), messages: [{ role: "system", content: prompt }, { role: "user", content: "اقترح أفضل نموذج مالي لمشروعي وأعد الدراسة الشاملة كاملة الآن بصيغة JSON فقط." }] });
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
    const finance = computeFinance(result.data.proposedFinance, parsed.data.currency);
    const { proposedFinance: _proposed, ...rest } = result.data;
    res.json({ result: { ...rest, finance } });
  } catch (error) {
    req.log.error({ requestId: req.id, errorName: error instanceof Error ? error.name : "unknown" }, "Economic feasibility AI request failed");
    res.status(503).json({ error: "MARKET_ANALYSIS_UNAVAILABLE" });
  }
});
export default router;
