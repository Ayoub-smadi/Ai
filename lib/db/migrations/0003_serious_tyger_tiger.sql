CREATE TABLE IF NOT EXISTS "ayoub_irrigation_notification_expiry" (
	"id" text PRIMARY KEY NOT NULL,
	"account_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ayoub_irrigation_notification_expiry_account_idx" ON "ayoub_irrigation_notification_expiry" USING btree ("account_key","expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ayoub_irrigation_notification_expiry_expires_idx" ON "ayoub_irrigation_notification_expiry" USING btree ("expires_at");
