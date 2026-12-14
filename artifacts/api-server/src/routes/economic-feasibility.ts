import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";

const router: IRouter = Router();
const requestSchema = z.object({
  projectType: z.string().trim().min(2).max(180), location: z.string().trim().min(2).max(180), waterSource: z.string().trim().min(2).max(120),
  landArea: z.number().finite().positive().max(1_000_000), areaUnit: z.string().trim().min(1).max(30), quantity: z.number().finite().positive().max(1_000_000_000), quantityUnit: z.string().trim().min(1).max(40),
  currency: z.string().trim().min(1).max(40), budget: z.number().finite().nonnegative().max(1_000_000_000).nullable().optional(), notes: z.string().trim().max(1500).optional(),
}).strict();
const resultSchema = z.object({
  executiveSummary: z.string().trim().min(20).max(1200), verdict: z.enum(["مناسب", "مناسب بشروط", "يحتاج دراسة ميدانية"]), score: z.number().int().min(0).max(100),
  market: z.object({ demand: z.string().trim().min(5).max(500), priceRange: z.string().trim().min(5).max(300), channels: z.array(z.string().trim().min(2).max(80)).min(1).max(5), timing: z.string().trim().min(5).max(300) }).strict(),
  agronomy: z.object({ suitability: z.string().trim().min(5).max(500), productionEstimate: z.string().trim().min(5).max(300), waterAdvice: z.string().trim().min(5).max(400) }).strict(),
  finance: z.object({ estimatedCosts: z.string().trim().min(5).max(400), estimatedRevenue: z.string().trim().min(5).max(400), breakEven: z.string().trim().min(5).max(300), assumptions: z.array(z.string().trim().min(3).max(300)).min(1).max(6) }).strict(),
  risks: z.array(z.string().trim().min(5).max(300)).min(2).max(6), actions: z.array(z.string().trim().min(5).max(300)).min(3).max(6), disclaimer: z.string().trim().min(20).max(500),
}).strict();
const WINDOW_MS = 60_000;
const requests = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string) { const now = Date.now(); const item = requests.get(ip); if (!item || item.resetAt < now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; } if (item.count >= 5) return true; item.count += 1; return false; }

router.post("/economic-feasibility", async (req, res): Promise<void> => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "INVALID_REQUEST" }); return; }
  if (rateLimited(req.ip || req.socket.remoteAddress || "unknown")) { res.status(429).json({ error: "RATE_LIMITED" }); return; }
  const apiKey = process.env.OPENAI_API_KEY || process.env.PLANT_ADVISOR_API_KEY || process.env.LANDSCAPE_OPENAI_API_KEY;
  if (!apiKey) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
  const prompt = [
    "أنت مستشار جدوى زراعية عملي يعمل باللغة العربية. حلّل المشروع التالي من زاوية السوق والإنتاج والمال والمخاطر.",
    "لا تدّعِ أنك تتصفح السوق لحظيًا ولا تخترع مصدرًا أو سعرًا دقيقًا. استخدم نطاقات وتقديرات مشروطة، واذكر بوضوح أن السوق يحتاج تحققًا محليًا.",
    "اربط التوصية بالموقع ومصدر المياه والمساحة والكمية. إذا كانت البيانات لا تكفي، اجعل verdict = يحتاج دراسة ميدانية وخفّض score.",
    "أعد JSON فقط دون Markdown وبالمفاتيح التالية حرفيًا: executiveSummary, verdict, score, market{demand,priceRange,channels,timing}, agronomy{suitability,productionEstimate,waterAdvice}, finance{estimatedCosts,estimatedRevenue,breakEven,assumptions}, risks, actions, disclaimer.",
    "اكتب جميع القيم بالعربية. اجعل actions عملية ومرتبة، واذكر في disclaimer أن النتيجة تقديرية وليست ضمانًا استثماريًا.",
    `بيانات صاحب المشروع: ${JSON.stringify(parsed.data)}`,
  ].join("\n");
  try {
    const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 1 });
    const completion = await client.chat.completions.create({ model: process.env.OPENAI_MODEL || "gpt-6-luna", max_completion_tokens: 2600, messages: [{ role: "system", content: prompt }, { role: "user", content: "أنشئ تقرير الجدوى الآن." }] });
    const content = completion.choices[0]?.message.content?.trim();
    if (!content) { res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return; }
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    let decoded: unknown; try { decoded = JSON.parse(cleaned); } catch { res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return; }
    const result = resultSchema.safeParse(decoded);
    if (!result.success) { res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return; }
    res.json({ result: result.data });
  } catch (error) {
    req.log.error({ requestId: req.id, errorName: error instanceof Error ? error.name : "unknown" }, "Economic feasibility AI request failed");
    res.status(502).json({ error: "AI_REQUEST_FAILED" });
  }
});
export default router;
