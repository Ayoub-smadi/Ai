export type FeatureUsage = { used: number; limit: number; remaining: number };
export type AiEntitlementStatus = {
  subscription: { active: boolean; planId: string | null; expiresAt: string | null };
  usage: { chat: FeatureUsage; plantAnalysis: FeatureUsage };
  paidFeatures: { landscapeAi: boolean; irrigationAi: boolean };
};

export async function fetchAiEntitlements(accountId: string, signal?: AbortSignal): Promise<AiEntitlementStatus> {
  const response = await fetch(`/api/ai-entitlements/status?accountId=${encodeURIComponent(accountId)}`, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`تعذر تحميل حالة الاشتراك (HTTP ${response.status}).`);
  return await response.json() as AiEntitlementStatus;
}
