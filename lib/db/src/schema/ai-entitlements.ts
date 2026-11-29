import { index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/** Server-owned counters; account keys are one-way hashes of the unverified Preview account IDs. */
export const aiUsageTable = pgTable(
  "ayoub_ai_usage",
  {
    accountKey: text("account_key").notNull(),
    feature: text("feature").notNull(),
    usageCount: integer("usage_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.accountKey, table.feature], name: "ayoub_ai_usage_account_feature_pk" }),
    index("ayoub_ai_usage_updated_idx").on(table.updatedAt),
  ],
);

/** Future payment integration may update this table; no public checkout or write route exists now. */
export const subscriptionEntitlementsTable = pgTable(
  "ayoub_subscription_entitlements",
  {
    accountKey: text("account_key").primaryKey(),
    planId: text("plan_id").notNull(),
    status: text("status").notNull().default("inactive"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ayoub_subscription_entitlements_status_idx").on(table.status, table.expiresAt)],
);
