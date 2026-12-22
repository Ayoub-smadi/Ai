import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { aiUsageTable, db, subscriptionEntitlementsTable } from "@workspace/db";

export const FREE_LIMITS = {
  chat: 3,
  feasibility: 1,
  irrigation: 1,
  landscape: 1,
  plantTreatment: 1,
} as const;
export type FreeFeature = keyof typeof FREE_LIMITS;

export const SUBSCRIPTION_PLANS = [
  { id: "starter", name: "Starter", priceUsd: 9.99, interval: "month" },
  {
    id: "professional",
    name: "Professional",
    priceUsd: 24.99,
    interval: "month",
  },
  { id: "business", name: "Business", priceUsd: 59.99, interval: "month" },
] as const;

/** Accept only opaque, client-generated persistent guest identifiers or established account IDs.
 * The raw identifier is never stored or logged; only its SHA-256 digest is used as the DB key.
 */
export function accountKeyFrom(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  if (!(
    /^[A-Za-z0-9_-]{24,128}$/.test(id) || /^user-[A-Za-z0-9_-]{8,120}$/.test(id)
  ))
    return null;
  return createHash("sha256").update(id, "utf8").digest("hex");
}

async function activeSubscription(accountKey: string) {
  const [subscription] = await db
    .select({
      planId: subscriptionEntitlementsTable.planId,
      startsAt: subscriptionEntitlementsTable.startsAt,
      expiresAt: subscriptionEntitlementsTable.expiresAt,
    })
    .from(subscriptionEntitlementsTable)
    .where(
      and(
        eq(subscriptionEntitlementsTable.accountKey, accountKey),
        eq(subscriptionEntitlementsTable.status, "active"),
      ),
    )
    .limit(1);
  const now = Date.now();
  return subscription &&
    subscription.startsAt.getTime() <= now &&
    subscription.expiresAt.getTime() > now
    ? subscription
    : null;
}

async function usageFor(
  accountKey: string,
  feature: FreeFeature,
): Promise<number> {
  const [usage] = await db
    .select({ usageCount: aiUsageTable.usageCount })
    .from(aiUsageTable)
    .where(
      and(
        eq(aiUsageTable.accountKey, accountKey),
        eq(aiUsageTable.feature, feature),
      ),
    )
    .limit(1);
  return Math.max(0, usage?.usageCount ?? 0);
}

export async function getEntitlementStatus(accountKey: string) {
  await normalizeLegacyChatUsage(accountKey);
  const [subscription, ...counts] = await Promise.all([
    activeSubscription(accountKey),
    ...Object.keys(FREE_LIMITS).map((feature) =>
      usageFor(accountKey, feature as FreeFeature),
    ),
  ]);
  const usage = Object.fromEntries(
    Object.entries(FREE_LIMITS).map(([feature, limit], index) => {
      const used = Math.min(counts[index] ?? 0, limit);
      return [feature, { used, limit, remaining: Math.max(0, limit - used) }];
    }),
  );
  const active = Boolean(subscription);
  return {
    subscription: {
      active,
      planId: subscription?.planId ?? null,
      expiresAt: subscription?.expiresAt.toISOString() ?? null,
    },
    plans: SUBSCRIPTION_PLANS,
    usage,
    paidFeatures: { landscapeAi: active, irrigationAi: active },
  };
}

export async function hasActiveSubscription(
  accountKey: string,
): Promise<boolean> {
  return Boolean(await activeSubscription(accountKey));
}

/**
 * The old two-question cap stored exhausted chat counters at three (two free uses
 * plus a blocked attempt). Normalize those pre-rollout rows once so the third free
 * question is available after the limit increase. The timestamp makes this a
 * one-time transition; later three-use counters are not reset.
 */
const CHAT_QUOTA_COMPATIBILITY_CUTOFF = new Date("2026-12-22T18:00:00.000Z");

async function normalizeLegacyChatUsage(accountKey: string): Promise<void> {
  const limit = FREE_LIMITS.chat;
  await db
    .update(aiUsageTable)
    .set({ usageCount: limit - 1, updatedAt: new Date() })
    .where(
      and(
        eq(aiUsageTable.accountKey, accountKey),
        eq(aiUsageTable.feature, "chat"),
        sql`${aiUsageTable.usageCount} >= ${limit} AND ${aiUsageTable.usageCount} <= ${limit + 1} AND ${aiUsageTable.updatedAt} < ${CHAT_QUOTA_COMPATIBILITY_CUTOFF}`,
      ),
    );
}

/** Atomically reserves a server-side allowance. The counter is capped one over quota. */
export async function consumeFreeUse(
  accountKey: string,
  feature: FreeFeature,
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limit = FREE_LIMITS[feature];
  if (feature === "chat") {
    await normalizeLegacyChatUsage(accountKey);
  }
  const [usage] = await db
    .insert(aiUsageTable)
    .values({ accountKey, feature, usageCount: 1, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [aiUsageTable.accountKey, aiUsageTable.feature],
      set: {
        usageCount: sql`LEAST(${aiUsageTable.usageCount} + 1, ${limit + 1})`,
        updatedAt: new Date(),
      },
    })
    .returning({ usageCount: aiUsageTable.usageCount });
  const rawUsed = usage?.usageCount ?? limit + 1;
  return { allowed: rawUsed <= limit, used: Math.min(rawUsed, limit), limit };
}
