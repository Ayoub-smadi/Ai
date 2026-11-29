CREATE TABLE "ayoub_ai_usage" (
	"account_key" text NOT NULL,
	"feature" text NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ayoub_ai_usage_account_feature_pk" PRIMARY KEY("account_key","feature")
);
--> statement-breakpoint
CREATE TABLE "ayoub_subscription_entitlements" (
	"account_key" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"status" text DEFAULT 'inactive' NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ayoub_ai_usage_updated_idx" ON "ayoub_ai_usage" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "ayoub_subscription_entitlements_status_idx" ON "ayoub_subscription_entitlements" USING btree ("status","expires_at");