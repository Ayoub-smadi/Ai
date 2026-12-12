import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";
import { eq } from "drizzle-orm";
import { clientStorageTable, db } from "@workspace/db";
import { AI_BILLING_ENABLED, accountKeyFrom, consumeFreeUse, hasActiveSubscription } from "../lib/ai-entitlements";

const router: IRouter = Router();
const requestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1600),
  })).max(8).optional(),
  context: z.enum(["chat", "plant-treatment", "plants", "landscape-editor", "irrigation-plan"]).optional(),
  accountId: z.string().max(128).optional(),
  soilImageDataUrl: z.string().min(100).max(5_000_000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  plantImageDataUrl: z.string().min(100).max(5_000_000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  irrigationPlants: z.array(z.object({
    id: z.string().trim().min(1).max(128),
    plantName: z.string().trim().min(1).max(160),
    region: z.string().trim().max(160),
    stage: z.string().trim().min(1).max(160),
    soilImageDataUrl: z.string().min(100).max(5_000_000)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
    plantImageDataUrl: z.string().min(100).max(5_000_000)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  }).strict()).min(1).max(6).optional(),
}).strict();
const responseSchema = z.object({ reply: z.string().min(1).max(4000) });
const irrigationSources = [
  { title: "FAO — Irrigation scheduling", url: "https://www.fao.org/4/t7202e/t7202e06.htm" },
  { title: "FAO — Crop evapotranspiration", url: "https://openknowledge.fao.org/bitstreams/e7d053e8-9c16-4ceb-80d5-990865b794c6/download" },
  { title: "University of Minnesota Extension — Basics of irrigation scheduling", url: "https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/basics-of-irrigation-scheduling" },
  { title: "USDA NRCS — Texture by feel", url: "https://www.nrcs.usda.gov/sites/default/files/2022-11/texture-by-feel.pdf" },
] as const;
const irrigationResultSchema = z.object({
  summaryAr: z.string().trim().min(8).max(900),
  plants: z.array(z.object({
    id: z.string().trim().min(1).max(128),
    litersPerPlant: z.number().finite().positive().max(5000),
    intervalDays: z.number().int().min(1).max(90),
    recommendationAr: z.string().trim().min(1).max(500),
    citations: z.array(z.object({ title: z.string().trim().min(2).max(200), url: z.string().url() }).strict()).min(1).max(4),
  }).strict()).min(1).max(6),
}).strict();

const OUT_OF_SCOPE_REPLY = "هذا السؤال خارج نطاق خدماتي. أستطيع مساعدتك فقط في الزراعة والنباتات والري والتسميد وعلاج مشاكل النباتات وتصميم الحدائق.";
const AGRICULTURE_TERMS = /زراعة|زراعي|نبات|شتل|شتلات|شجرة|أشجار|ورق|أوراق|ساق|جذر|جذور|تربة|تراب|ري|سقاية|ماء|تسميد|سماد|مبيد|مرض|آفة|حشرة|ذبول|اصفرار|زيتون|ليمون|حمضيات|ورد|حديقة|لاندسكيب|تنسيق|مشتل|محصول|بذور|غرس|تقلي[م]|زهر|فاكهة|خضار|عشب|نجيلة|soil|plant|tree|crop|farm|farming|agriculture|irrigation|fertilizer|pest|disease|garden|landscape|nursery|watering|pruning|seed/i;
const GREETING = /^(مرحبا|مرحباً|اهلا|أهلا|السلام عليكم|شكرا|شكرًا|hello|hi|thanks|thank you)[!.،؟?\s]*$/i;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const requestsByIp = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  for (const [knownIp, window] of requestsByIp) {
    if (window.resetAt <= now) requestsByIp.delete(knownIp);
  }
  const window = requestsByIp.get(ip);
  if (!window || window.resetAt <= now) {
    requestsByIp.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (window.count >= MAX_REQUESTS_PER_WINDOW) return true;
  window.count += 1;
  return false;
}

function isClearlyOutsideAgriculture(message: string): boolean {
  return !GREETING.test(message) && !AGRICULTURE_TERMS.test(message);
}

async function loadTrainingKnowledge(): Promise<string> {
  try {
    const rows = await db
      .select({ value: clientStorageTable.storageValue })
      .from(clientStorageTable)
      .where(eq(clientStorageTable.scope, "training"));
    const sources = rows.flatMap((row) => {
      try {
        const source = JSON.parse(row.value) as { name?: unknown; content?: unknown; usable?: unknown };
        if (source.usable === false || typeof source.content !== "string" || !source.content.trim()) return [];
        return [`المصدر: ${typeof source.name === "string" ? source.name : "مصدر معرفة"}\n${source.content.trim()}`];
      } catch {
        return [];
      }
    });
    return sources.join("\n\n").slice(0, 120_000);
  } catch {
    return "";
  }
}

router.post("/agriculture-chat", async (req, res): Promise<void> => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "INVALID_REQUEST" });
    return;
  }
  const { message, history = [], context = "chat", accountId, irrigationPlants } = parsed.data;
  if (context === "irrigation-plan" && !irrigationPlants) {
    res.status(400).json({ error: "IRRIGATION_PLANTS_REQUIRED" });
    return;
  }
  if (isClearlyOutsideAgriculture(message)) {
    res.json(responseSchema.parse({ reply: OUT_OF_SCOPE_REPLY }));
    return;
  }
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isRateLimited(ip)) {
    res.status(429).json({ error: "RATE_LIMITED" });
    return;
  }
  const apiKey = process.env.OPENAI_API_KEY || process.env.PLANT_ADVISOR_API_KEY || process.env.LANDSCAPE_OPENAI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "AI_NOT_CONFIGURED" });
    return;
  }

  const accountKey = accountKeyFrom(accountId);
  if (!accountKey) {
    res.status(401).json({ error: "ACCOUNT_REQUIRED" });
    return;
  }
  const subscriptionActive = await hasActiveSubscription(accountKey);
  if (AI_BILLING_ENABLED && (context === "landscape-editor" || context === "irrigation-plan")) {
    if (!subscriptionActive) {
      res.status(402).json({ error: "SUBSCRIPTION_REQUIRED", feature: context === "landscape-editor" ? "landscape" : "irrigation" });
      return;
    }
  } else if (AI_BILLING_ENABLED && !subscriptionActive) {
    const usage = await consumeFreeUse(accountKey, "chat");
    if (!usage.allowed) {
      res.status(402).json({ error: "SUBSCRIPTION_REQUIRED", feature: "chat", used: usage.used, limit: usage.limit });
      return;
    }
  }

  if (context === "irrigation-plan") {
    // Catalog verification did not confirm vision support for the configured models.
    // Keep this route closed until an explicitly supported vision model is configured.
    if (process.env.IRRIGATION_VISION_ENABLED !== "true") {
      res.status(503).json({ error: "AI_VISION_UNAVAILABLE" });
      return;
    }
    const systemPrompt = [
      "أنت مساعد زراعي متخصص في الري. أجب بالعربية فقط وباختصار حذر.",
      "ستتلقى قائمة نباتات مرقمة بالمعرّفات. أعد بنداً واحداً فقط لكل معرّف وبالمعرّف نفسه تماماً، ولكل نبات توصية مستقلة بماء اللترات لكل نبات وفاصل الأيام. لا تدمج النباتات ولا تحذف أو تضف معرّفات.",
      "أنشئ نتيجة ري فقط إن كانت معلومات كل نبات ومنطقته ومرحلة نموه وصورة تربته كافية؛ استخدم صورة النبات الاختيارية لملاحظة العلامات الظاهرة فقط. لا تخترع معدلات أو مواعيد أو كميات. إن لم تكفِ الأدلة لأي نبات، لا تنتج خطة تخمينية.",
      "الصورة لا تثبت حموضة التربة أو ملوحتها أو خصوبتها. USDA texture-by-feel يتطلب عينة ملموسة واختبارًا يدويًا، ولا يمكن حسمه من صورة.",
      "لكل نبات أرفق 1 إلى 4 استشهادات من قائمة المصادر فقط، ولا تخترع أسماء أو روابط. أعد JSON فقط بالشكل {summaryAr, plants:[{id, litersPerPlant, intervalDays, recommendationAr, citations:[{title,url}]}]}.",
      `المصادر المسموح بها حصريًا: ${JSON.stringify(irrigationSources)}`,
    ].join("\n");
    try {
      const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 1 });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-6-luna",
        max_completion_tokens: 3200,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: [
            { type: "text", text: `${message}\nبيانات النباتات المطلوب تحليلها (احتفظ بالمعرّفات كما هي): ${JSON.stringify(irrigationPlants!.map(({ id, plantName, region, stage }) => ({ id, plantName, region, stage })))}` },
            ...irrigationPlants!.flatMap((plant) => [
              { type: "text" as const, text: `معرّف ${plant.id}: الصورة التالية لعينة التربة الخاصة بـ${plant.plantName}؛ صف الظاهر فقط ولا تستنتج خواصًا كيميائية.` },
              { type: "image_url" as const, image_url: { url: plant.soilImageDataUrl, detail: "auto" as const } },
              ...(plant.plantImageDataUrl ? [
                { type: "text" as const, text: `صورة النبتة ذات المعرّف ${plant.id}؛ لاحظ الأعراض المرئية فقط.` },
                { type: "image_url" as const, image_url: { url: plant.plantImageDataUrl, detail: "auto" as const } },
              ] : []),
            ]),
          ] },
        ],
      });
      const content = completion.choices[0]?.message.content?.trim();
      if (!content) { res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return; }
      let decoded: unknown;
      try { decoded = JSON.parse(content); } catch { res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return; }
      const validated = irrigationResultSchema.safeParse(decoded);
      const sourceByUrl = new Map<string, (typeof irrigationSources)[number]>(irrigationSources.map((source) => [source.url, source]));
      const submittedIds = irrigationPlants!.map((plant) => plant.id);
      const returnedIds = validated.success ? validated.data.plants.map((plant) => plant.id) : [];
      if (!validated.success ||
          new Set(submittedIds).size !== submittedIds.length ||
          returnedIds.length !== submittedIds.length ||
          new Set(returnedIds).size !== returnedIds.length ||
          submittedIds.some((id) => !returnedIds.includes(id)) ||
          validated.data.plants.some((plant) => plant.citations.some((citation) => !sourceByUrl.has(citation.url)))) {
        res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return;
      }
      const plants = validated.data.plants.map((plant) => ({
        ...plant,
        citations: plant.citations.map((citation) => sourceByUrl.get(citation.url)!),
      }));
      res.json({ result: { summaryAr: validated.data.summaryAr, plants } });
    } catch {
      res.status(502).json({ error: "AI_REQUEST_FAILED" });
    }
    return;
  }
  const trainingKnowledge = await loadTrainingKnowledge();
  const systemPrompt = [
    "أنت المساعد الزراعي الرسمي لمؤسسة القادري الزراعية في الأردن.",
    "اختصاصك حصراً: النباتات والشتلات والأشجار والمحاصيل والتربة والري والسقاية والتسميد والآفات والأمراض النباتية والمشاتل وتنسيق الحدائق واللاندسكيب.",
    `إذا كان السؤال لا يتعلّق مباشرة بهذه المجالات، أجب حرفياً: ${OUT_OF_SCOPE_REPLY}`,
    "لا تجب عن البرمجة أو الأخبار أو السياسة أو الرياضة أو الدراسة العامة أو الطب البشري أو القانون أو المال أو أي موضوع غير زراعي.",
    "إذا كان السؤال الزراعي ناقص التفاصيل، اسأل سؤالاً توضيحياً قصيراً بدلاً من اختراع معلومات.",
    "أجب بالعربية عندما يكتب المستخدم بالعربية، وبالإنجليزية عندما يكتب بالإنجليزية. كن عملياً ومختصراً.",
    "لا تقدّم تشخيصاً قطعياً من صورة واحدة، ولا تذكر جرعات مبيدات خطرة دون ملصق المنتج أو فحص مهندس زراعي. نبّه إلى فحص التربة أو مراجعة مهندس عند الحاجة.",
    `صفحة الاستخدام الحالية: ${context}. في صفحة plant-treatment ركّز على قراءة العلامات الظاهرة في النبات، وفي plants ركّز على العناية والري، وفي landscape-editor ركّز على توزيع النباتات والعناصر في المخطط.`,
    trainingKnowledge
      ? `معرفة صاحب الموقع المحفوظة في قاعدة التدريب (استخدمها عندما تكون مرتبطة بالسؤال، ولا تخترع حقائق غير موجودة فيها):\n${trainingKnowledge}`
      : "لا توجد معرفة إضافية محفوظة في قاعدة التدريب.",
  ].join("\n");

  try {
    const client = new OpenAI({ apiKey, timeout: 45_000, maxRetries: 1 });
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-6-luna",
      max_completion_tokens: 1200,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.slice(-8),
        { role: "user", content: message },
      ],
    });
    const reply = completion.choices[0]?.message.content?.trim();
    if (!reply) {
      res.status(502).json({ error: "INVALID_AI_RESPONSE" });
      return;
    }
    res.json(responseSchema.parse({ reply }));
  } catch (error) {
    const errorStatus = typeof error === "object" && error !== null && "status" in error
      ? (error as { status?: unknown }).status
      : undefined;
    req.log.error({
      requestId: req.id,
      errorName: error instanceof Error ? error.name : "unknown",
      errorStatus,
    }, "Agriculture AI request failed");
    if (errorStatus === 429) {
      res.status(429).json({ error: "AI_PROVIDER_RATE_LIMITED" });
      return;
    }
    res.status(502).json({ error: "AI_REQUEST_FAILED" });
  }
});

export default router;
