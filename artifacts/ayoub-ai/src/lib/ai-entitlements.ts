import { getCurrentAccessToken } from '@/lib/supabase';
export type FeatureUsage = { used: number; limit: number | null; remaining: number | null };
export type AiEntitlementStatus = {
  subscription: { active: boolean; planId: string | null; expiresAt: string | null };
  usage: {
    chat: FeatureUsage;
    feasibility: FeatureUsage;
    irrigation: FeatureUsage;
    landscape: FeatureUsage;
    plantAnalysis: FeatureUsage;
    plantTreatment: FeatureUsage;
  };
  paidFeatures: { landscapeAi: boolean; irrigationAi: boolean };
  isAdmin?: boolean;
  unlimited?: boolean;
};

export async function fetchAiEntitlements(identityId: string, signal?: AbortSignal, isGuest = false): Promise<AiEntitlementStatus> {
  const identityParam = isGuest ? 'guestId' : 'accountId';
  const accessToken = await getCurrentAccessToken();
  const response = await fetch(`/api/ai-entitlements/status?${identityParam}=${encodeURIComponent(identityId)}`, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    signal,
  });
  if (!response.ok) throw new Error(`تعذر تحميل حالة الاشتراك (HTTP ${response.status}).`);
  return await response.json() as AiEntitlementStatus;
}
