import type { FreeFeature } from "./ai-entitlements";

const ADMIN_FEATURES: readonly FreeFeature[] = ["chat", "feasibility", "irrigation", "landscape", "plantTreatment"];

export function getAdminEntitlementStatus() {
  const usage = Object.fromEntries(ADMIN_FEATURES.map((feature) => [feature, { used: 0, limit: null, remaining: null }])) as Record<FreeFeature, { used: 0; limit: null; remaining: null }>;
  return {
    isAdmin: true,
    unlimited: true,
    subscription: { active: true, planId: "admin", expiresAt: null },
    plans: [],
    usage: { ...usage, plantAnalysis: { used: 0 as const, limit: null, remaining: null } },
    paidFeatures: { landscapeAi: true, irrigationAi: true },
  };
}
