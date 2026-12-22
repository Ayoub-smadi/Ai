import OpenAI from "openai";

const BUILT_IN_MODEL = "gpt-6-luna";

function withV1Path(url: string): string {
  return url.replace(/\/$/, "").endsWith("/v1") ? url.replace(/\/$/, "") : `${url.replace(/\/$/, "")}/v1`;
}

export function isPlatformAiConfigured(): boolean {
  return Boolean(
    (process.env.BUILT_IN_FORGE_API_URL && process.env.BUILT_IN_FORGE_API_KEY) ||
    process.env.OPENAI_API_KEY ||
    process.env.PLANT_ADVISOR_API_KEY ||
    process.env.LANDSCAPE_OPENAI_API_KEY,
  );
}

export function createPlatformAiClient(options: { baseUrlEnv?: string; apiKeyEnv?: string } = {}): OpenAI | null {
  const builtInUrl = process.env.BUILT_IN_FORGE_API_URL;
  const builtInKey = process.env.BUILT_IN_FORGE_API_KEY;
  if (builtInUrl && builtInKey) {
    return new OpenAI({
      apiKey: builtInKey,
      baseURL: withV1Path(builtInUrl),
      timeout: 45_000,
      maxRetries: 1,
    });
  }

  const apiKey = options.apiKeyEnv ? process.env[options.apiKeyEnv] : undefined;
  const fallbackKey = apiKey || process.env.OPENAI_API_KEY || process.env.PLANT_ADVISOR_API_KEY || process.env.LANDSCAPE_OPENAI_API_KEY;
  if (!fallbackKey) return null;

  const configuredBaseUrl = options.baseUrlEnv ? process.env[options.baseUrlEnv] : undefined;
  const directBaseUrl = configuredBaseUrl || (fallbackKey.startsWith("sk-") ? process.env.OPENAI_DIRECT_BASE_URL || "https://api.openai.com/v1" : undefined);
  return new OpenAI({
    apiKey: fallbackKey,
    ...(directBaseUrl ? { baseURL: directBaseUrl } : {}),
    timeout: 45_000,
    maxRetries: 1,
  });
}

export function platformAiModel(options: { modelEnv?: string; fallbackEnv?: string } = {}): string {
  const explicitModel = (options.modelEnv && process.env[options.modelEnv])
    || (options.fallbackEnv && process.env[options.fallbackEnv])
    || process.env.WEBDEV_AI_MODEL;
  if (explicitModel) return explicitModel;
  if (process.env.BUILT_IN_FORGE_API_URL && process.env.BUILT_IN_FORGE_API_KEY) return BUILT_IN_MODEL;
  return process.env.OPENAI_MODEL || BUILT_IN_MODEL;
}

export function platformAiMaxTokens(): number {
  return 4096;
}
