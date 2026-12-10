import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { aiUsageTable, db, subscriptionEntitlementsTable } from "@workspace/db";

export const FREE_LIMITS = { chat: 3, plantAnalysis: 1 } as const;
// AI remains open for testing until billing is explicitly enabled.
export const AI_BILLING_ENABLED = process.env.AI_BILLING_ENABLED === "true";
export type FreeFeature = keyof typeof FREE_LIMITS;

export function accountKeyFrom(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const accountId = value.trim();
  if (!/^user-[A-Za-z0-9_-]{8,120}$/.test(accountId)) return null;
  return createHash("sha256").update(accountId).digest("hex");
}

async function activeSubscription(accountKey: string) {
  const [subscription] = await db
    .select({ planId: subscriptionEntitlementsTable.planId, startsAt: subscriptionEntitlementsTable.startsAt, expiresAt: subscriptionEntitlementsTable.expiresAt })
    .from(subscriptionEntitlementsTable)
    .where(and(
      eq(subscriptionEntitlementsTable.accountKey, accountKey),
      eq(subscriptionEntitlementsTable.status, "active"),
    ))
    .limit(1);
  const now = Date.now();
  return subscription && subscription.startsAt.getTime() <= now && subscription.expiresAt.getTime() > now ? subscription : null;
}

async function usageFor(accountKey: string, feature: FreeFeature): Promise<number> {
  const [usage] = await db
    .select({ usageCount: aiUsageTable.usageCount })
    .from(aiUsageTable)
    .where(and(eq(aiUsageTable.accountKey, accountKey), eq(aiUsageTable.feature, feature)))
    .limit(1);
  return Math.max(0, usage?.usageCount ?? 0);
}

export async function getEntitlementStatus(accountKey: string) {
  const subscription = await activeSubscription(accountKey);
  const [chatRaw, plantRaw] = await Promise.all([
    usageFor(accountKey, "chat"),
    usageFor(accountKey, "plantAnalysis"),
  ]);
  const chatUsed = Math.min(chatRaw, FREE_LIMITS.chat);
  const plantUsed = Math.min(plantRaw, FREE_LIMITS.plantAnalysis);
  const isActive = Boolean(subscription);
  return {
    subscription: {
      active: isActive,
      planId: subscription?.planId ?? null,
      expiresAt: subscription?.expiresAt.toISOString() ?? null,
    },
    usage: {
      chat: { used: chatUsed, limit: FREE_LIMITS.chat, remaining: Math.max(0, FREE_LIMITS.chat - chatUsed) },
      plantAnalysis: { used: plantUsed, limit: FREE_LIMITS.plantAnalysis, remaining: Math.max(0, FREE_LIMITS.plantAnalysis - plantUsed) },
    },
    paidFeatures: { landscapeAi: AI_BILLING_ENABLED ? isActive : true, irrigationAi: AI_BILLING_ENABLED ? isActive : true },
  };
}

export async function hasActiveSubscription(accountKey: string): Promise<boolean> {
  return Boolean(await activeSubscription(accountKey));
}

/** Reserves an allowance atomically before calling a paid AI provider. */
export async function consumeFreeUse(accountKey: string, feature: FreeFeature): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limit = FREE_LIMITS[feature];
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
