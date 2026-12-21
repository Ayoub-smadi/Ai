import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** Server-owned counters keyed only by a SHA-256 digest, never by the raw guest/account identifier. */
export const aiUsageTable = pgTable(
  "ayoub_ai_usage",
  {
    accountKey: text("account_key").notNull(),
    feature: text("feature").notNull(),
    usageCount: integer("usage_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.accountKey, table.feature],
      name: "ayoub_ai_usage_account_feature_pk",
    }),
    index("ayoub_ai_usage_updated_idx").on(table.updatedAt),
  ],
);

/** Payment integrations may later update this table; there is intentionally no public write/checkout route. */
export const subscriptionEntitlementsTable = pgTable(
  "ayoub_subscription_entitlements",
  {
    accountKey: text("account_key").primaryKey(),
    planId: text("plan_id").notNull(),
    status: text("status").notNull().default("inactive"),
    startsAt: timestamp("starts_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ayoub_subscription_entitlements_status_idx").on(
      table.status,
      table.expiresAt,
    ),
  ],
);

/** Audit record for each free irrigation result's in-app notification expiration (three days after creation). */
export const irrigationNotificationExpiryTable = pgTable(
  "ayoub_irrigation_notification_expiry",
  {
    id: text("id").primaryKey(),
    accountKey: text("account_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("ayoub_irrigation_notification_expiry_account_idx").on(
      table.accountKey,
      table.expiresAt,
    ),
    index("ayoub_irrigation_notification_expiry_expires_idx").on(
      table.expiresAt,
    ),
  ],
);
