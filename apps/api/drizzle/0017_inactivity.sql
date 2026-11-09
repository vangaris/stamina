-- Inactivity expiry (ticket 20): when the person last opened the app, and when the warning email
-- before deletion was sent. Existing rows start at the migration time. `app_user` already has its
-- RLS policy (owner, forced) and the app role's grants; the sweep reads it as the table owner.
ALTER TABLE "app_user" ADD COLUMN "last_active_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "inactivity_warned_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "app_user_last_active_at" ON "app_user" USING btree ("last_active_at");