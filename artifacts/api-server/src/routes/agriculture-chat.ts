import { Router, type IRouter } from "express";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";
import { eq } from "drizzle-orm";
import { clientStorageTable, db } from "@workspace/db";
import { accountKeyFrom, consumeFreeUse, hasActiveSubscription, type FreeFeature } from "../lib/ai-entitlements";
import { createPlatformAiClient, isPlatformAiConfigured, platformAiMaxTokens, platformAiModel } from "../lib/platform-ai";

import { getAdminUser } from "../lib/admin-access";
const router: IRouter = Router();
const irrigationFactorsSchema = z.object({
  locationType: z.string().trim().min(1).max(100),
  cultivar: z.string().trim().min(1).max(160),
  plantAge: z.string().trim().min(1).max(100),
  plantSize: z.string().trim().min(1).max(200),
  seasonMonth: z.string().trim().min(1).max(100),
  soilMoisturePercent: z.number().finite().min(0).max(100),
  soilType: z.string().trim().min(1).max(120),
  healthStatus: z.string().trim().min(1).max(240),
  growthStage: z.string().trim().min(1).max(160),
  irrigationSystem: z.string().trim().min(1).max(160),
}).strict();
const requestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1600),
  })).max(8).optional(),
  context: z.enum(["chat", "plant-treatment", "plants", "landscape-editor", "irrigation-plan"]).optional(),
  accountId: z.string().max(128).optional(),
  guestId: z.string().max(128).optional(),
  soilImageDataUrl: z.string().min(100).max(5_000_000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  plantImageDataUrl: z.string().min(100).max(5_000_000)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).optional(),
  irrigationPlants: z.array(z.object({
    id: z.string().trim().min(1).max(128),
    plantName: z.string().trim().min(1).max(160),
    country: z.string().trim().min(1).max(100),
    region: z.string().trim().max(160),
    stage: z.string().trim().min(1).max(160),
    factors: irrigationFactorsSchema,
    soilImageDataUrl: z.string().min(100).max(5_000_000)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
    plantImageDataUrl: z.string().min(100).max(5_000_000)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
  }).strict()).min(1).optional(),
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
    recommendationAr: z.string().trim().min(3).max(500),
  }).strict()).min(1),
}).strict();
const irrigationOutputJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summaryAr: { type: "string" },
    plants: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          litersPerPlant: { type: "number" },
          intervalDays: { type: "integer" },
          recommendationAr: { type: "string" },
        },
        required: ["id", "litersPerPlant", "intervalDays", "recommendationAr"],
      },
    },
  },
  required: ["summaryAr", "plants"],
} as const;

const OUT_OF_SCOPE_REPLY = "هذا السؤال خارج نطاق خدماتي. أستطيع مساعدتك فقط في الزراعة والنباتات والري والتسميد وعلاج مشاكل النباتات وتصميم الحدائق.";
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

// Admin-added knowledge must only influence an answer when the visitor
// actually asks about it. Score each source against the current question
// (plus recent conversation) by shared significant terms; sources with no
// topical overlap are not injected into the prompt at all.
const KNOWLEDGE_STOP_WORDS = new Set([
  "التي", "الذي", "هذا", "هذه", "ذلك", "على", "إلى", "من", "في", "عن", "أن", "إن", "ما", "لا", "لم", "لن",
  "هو", "هي", "كان", "كانت", "يكون", "عند", "بعد", "قبل", "مع", "بين", "أو", "و", "ثم", "حتى", "إذا", "لقد",
  "قد", "كل", "أي", "كيف", "ماذا", "متى", "أين", "لماذا", "هل", "the", "a", "an", "and", "or", "of", "to", "in",
  "is", "are", "was", "were", "it", "its", "this", "that", "with", "for", "on", "at", "by", "from", "how", "what",
]);

function knowledgeTerms(text: string): Set<string> {
  const normalized = text
    .toLocaleLowerCase("ar")
    .replace(/[ً-ْٰ]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");
  return new Set(
    normalized.split(/\s+/).filter((term) => term.length >= 3 && !KNOWLEDGE_STOP_WORDS.has(term)),
  );
}

async function loadRelevantTrainingKnowledge(queryTexts: string[]): Promise<string> {
  const query = knowledgeTerms(queryTexts.join(" "));
  if (!query.size) return "";
  try {
    const rows = await db
      .select({ value: clientStorageTable.storageValue })
      .from(clientStorageTable)
      .where(eq(clientStorageTable.scope, "training"));
    const scored = rows.flatMap((row) => {
      try {
        const source = JSON.parse(row.value) as { name?: unknown; content?: unknown; usable?: unknown };
        if (source.usable === false || typeof source.content !== "string" || !source.content.trim()) return [];
        const name = typeof source.name === "string" ? source.name : "مصدر معرفة";
        const content = source.content.trim();
        const terms = knowledgeTerms(`${name}\n${content}`);
        let score = 0;
        for (const term of query) if (terms.has(term)) score += 1;
        return [{ name, content, score }];
      } catch {
        return [];
      }
    }).filter((source) => source.score > 0);
    scored.sort((a, b) => b.score - a.score);
    return scored
      .slice(0, 5)
      .map((source) => `المصدر: ${source.name}\n${source.content}`)
      .join("\n\n")
      .slice(0, 60_000);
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
  const { message, history = [], context = "chat", accountId, guestId, irrigationPlants } = parsed.data;
  if (context === "irrigation-plan" && !irrigationPlants) {
    res.status(400).json({ error: "IRRIGATION_PLANTS_REQUIRED" });
    return;
  }
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isRateLimited(ip)) {
    res.status(429).json({ error: "RATE_LIMITED" });
    return;
  }
  if (!isPlatformAiConfigured()) {
    res.status(503).json({ error: "AI_NOT_CONFIGURED" });
    return;
  }

  const adminUser = await getAdminUser(req);
  if (!adminUser) {
    const accountKey = accountKeyFrom(guestId) ?? accountKeyFrom(accountId);
    if (!accountKey) {
      res.status(401).json({ error: "ACCOUNT_REQUIRED" });
      return;
    }
    const subscriptionActive = await hasActiveSubscription(accountKey);
    if (!subscriptionActive) {
      const feature: FreeFeature = context === "irrigation-plan" ? "irrigation"
        : context === "landscape-editor" ? "landscape"
        : context === "plant-treatment" ? "plantTreatment" : "chat";
      const usage = await consumeFreeUse(accountKey, feature);
      if (!usage.allowed) {
        res.status(402).json({ error: "SUBSCRIPTION_REQUIRED", feature, used: usage.used, limit: usage.limit });
        return;
      }
    }
  }

  if (context === "irrigation-plan") {
    const systemPrompt = [
      "أنت مساعد زراعي متخصص في الري. أجب بالعربية فقط وباختصار حذر.",
      "ستتلقى قائمة نباتات بالمعرّفات تتضمن عوامل الري كاملة وصورة التربة وصورة النبتة. أعد نتيجة مستقلة واحدة لكل معرّف وبالمعرّف نفسه تماماً، ولا تدمج النباتات ولا تحذف أو تضف معرّفات.",
      "اعتمد على كل عامل مدخل: نوع النبات وصنفه، مكانه، عمره، حجمه، الشهر والفصل، رطوبة التربة الحالية، نوع التربة، الحالة الصحية، مرحلة النمو، ونظام الري. اقرأ صورة التربة وصورة النبتة كأدلة إضافية، ولا تجعل الصورة وحدها مصدرًا لقياس غير ظاهر. أخرج كمية ماء واقعية باللترات لكل نبتة وفاصلًا صحيحًا بالأيام بين 1 و90، مع توصية قصيرة تشرح أثر العوامل وحدود التقدير. لا تتجاهل أي عامل ولا تخترع معلومات ناقصة.",
      "لا تُنشئ استشهادات أو روابط؛ الخادم سيرفق مصادره المعتمدة بعد التحقق. أعد JSON فقط بالشكل {summaryAr, plants:[{id,litersPerPlant,intervalDays,recommendationAr}]}.",
      `المصادر المسموح بها حصريًا: ${JSON.stringify(irrigationSources)}`,
    ].join("\n");
    try {
      const client = createPlatformAiClient({ baseUrlEnv: "PLANT_ADVISOR_BASE_URL", apiKeyEnv: "PLANT_ADVISOR_API_KEY" });
      if (!client) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
      const completion = await client.chat.completions.create({
        model: platformAiModel({ modelEnv: "PLANT_ADVISOR_MODEL" }),
        max_completion_tokens: platformAiMaxTokens(),
        response_format: {
          type: "json_schema",
          json_schema: { name: "irrigation_plan", strict: true, schema: irrigationOutputJsonSchema },
        },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: [
            { type: "text", text: `${message}\nبيانات النباتات المطلوب تحليلها (احتفظ بالمعرّفات كما هي): ${JSON.stringify(irrigationPlants!.map(({ id, plantName, country, region, stage, factors }) => ({ id, plantName, country, region, stage, factors })))}` },
            ...irrigationPlants!.flatMap((plant) => [
              { type: "text" as const, text: `معرّف ${plant.id}: الصورة التالية لعينة التربة الخاصة بـ${plant.plantName}؛ استخدمها مع العوامل المدخلة ولا تستنتج خواصًا كيميائية غير ظاهرة.` },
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
      if (!content) {
        req.log.warn({ requestId: req.id, reason: "empty_model_content" }, "Irrigation AI returned no content");
        res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return;
      }
      let decoded: unknown;
      try { decoded = JSON.parse(content); } catch {
        req.log.warn({ requestId: req.id, reason: "invalid_json" }, "Irrigation AI returned invalid JSON");
        res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return;
      }
      const validated = irrigationResultSchema.safeParse(decoded);
      const submittedIds = irrigationPlants!.map((plant) => plant.id);
      const returnedIds = validated.success ? validated.data.plants.map((plant) => plant.id) : [];
      if (!validated.success ||
          new Set(submittedIds).size !== submittedIds.length ||
          returnedIds.length !== submittedIds.length ||
          new Set(returnedIds).size !== returnedIds.length ||
          submittedIds.some((id) => !returnedIds.includes(id))) {
        req.log.warn({
          requestId: req.id,
          reason: validated.success ? "ids_mismatch" : "schema_validation_failed",
          submittedPlantCount: submittedIds.length,
          returnedPlantCount: returnedIds.length,
        }, "Irrigation AI result failed validation");
        res.status(502).json({ error: "INVALID_AI_RESPONSE" }); return;
      }
      const verifiedCitations = irrigationSources.slice(0, 3);
      const plants = validated.data.plants.map((plant) => ({ ...plant, citations: verifiedCitations }));
      res.json({ result: { summaryAr: validated.data.summaryAr, plants } });
    } catch {
      res.status(502).json({ error: "AI_REQUEST_FAILED" });
    }
    return;
  }
  const trainingKnowledge = await loadRelevantTrainingKnowledge([
    message,
    ...history.slice(-4).map((entry) => entry.content),
  ]);
  const systemPrompt = [
    "أنت المساعد الزراعي الذكي للموقع، وتخدم المستخدمين في أي دولة. لا تفترض أن المستخدم في الأردن أو في أي بلد آخر من اسم الموقع أو لغة السؤال أو بيانات التدريب.",
    "اختصاصك حصراً: النباتات والشتلات والأشجار والمحاصيل والتربة والري والسقاية والتسميد والآفات والأمراض النباتية والمشاتل وتنسيق الحدائق واللاندسكيب.",
    `إذا كان السؤال لا يتعلّق مباشرة بهذه المجالات، أجب حرفياً: ${OUT_OF_SCOPE_REPLY}`,
    "لا تجب عن البرمجة أو الأخبار أو السياسة أو الرياضة أو الدراسة العامة أو الطب البشري أو القانون أو المال أو أي موضوع غير زراعي.",
    "إذا كانت معلومة ناقصة ستغيّر التوصية الزراعية أو سلامتها بشكل ملموس، فلا تعطِ توصية محددة ولا تخمّن: اطرح سؤالاً واحداً واضحاً عن أهم معلومة ناقصة وانتظر جواب المستخدم قبل تقديم التوصية. اسأل فقط عن تفاصيل مؤثرة، مثل نوع النبات أو مرحلته أو الأعراض أو المنطقة في الأسئلة الموسمية أو طريقة الري عند تقدير الكميات.",
    "لا تفترض البلد أو المنطقة أو نوع النبات أو ظروف الزراعة من لغة السؤال أو اسم الموقع أو بيانات التدريب. إذا لم تكن المعلومة الناقصة مؤثرة، أجب بما هو متاح واذكر بوضوح حدود الجواب أو أي احتمال مشروط بدلاً من تقديم الافتراض كأنه حقيقة.",
    "في أسئلة مواعيد الزراعة، اسأل عن البلد/المنطقة أو ظروف البيت البلاستيكي قبل إعطاء موعد محدد إذا كان غيابها قد يغيّر التوصية؛ لا تفترض الأردن. إذا أجاب المستخدم عن سؤال توضيحي سابق، استخدم إجابته وأكمل دون تكرار السؤال.",
    "نسّق الإجابة عند الحاجة بعناوين قصيرة وبخط عريض للنقاط المهمة وقوائم واضحة باستخدام Markdown القياسي. لا تضع علامات التنسيق كنص ظاهر للمستخدم، ولا تفرط في العناوين.",
    "أجب بالعربية عندما يكتب المستخدم بالعربية، وبالإنجليزية عندما يكتب بالإنجليزية. كن عملياً ومختصراً.",
    "لا تقدّم تشخيصاً قطعياً من صورة واحدة، ولا تذكر جرعات مبيدات خطرة دون ملصق المنتج أو فحص مهندس زراعي. نبّه إلى فحص التربة أو مراجعة مهندس عند الحاجة.",
    `صفحة الاستخدام الحالية: ${context}. في صفحة plant-treatment حلّل العلامات الظاهرة في النبات ثم أعطِ جواباً مختصراً ومنظماً يتضمن: الاحتمال الأقرب، خطوات العلاج والعناية العملية، وما يجب تجنبه، واسأل عن معلومة واحدة فقط إذا كانت ضرورية. لا تكتفِ بوصف الأعراض. في plants ركّز على العناية والري، وفي landscape-editor ركّز على توزيع النباتات والعناصر في المخطط.`,
    trainingKnowledge
      ? `معرفة صاحب الموقع المحفوظة في قاعدة التدريب والمرتبطة بسؤال المستخدم (استخدمها كمصدر سياقي فقط عند الحاجة، ولا تعتبرها تحديداً جغرافياً للمستخدم. إذا وجدت فيها جواباً مباشراً مرتبطاً بالسؤال، فاعتمده دون افتراض أن المستخدم في الأردن؛ وإذا لم تجد جواباً، أجب من معرفتك العامة. لا تخترع حقائق غير موجودة في المعرفة المحفوظة):\n${trainingKnowledge}`
      : "لا توجد معرفة إضافية مرتبطة بهذا السؤال في قاعدة التدريب؛ أجب من معرفتك العامة الزراعية.",
  ].join("\n");

  try {
    const client = createPlatformAiClient();
    if (!client) { res.status(503).json({ error: "AI_NOT_CONFIGURED" }); return; }
    const completion = await client.chat.completions.create({
      model: platformAiModel(),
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
