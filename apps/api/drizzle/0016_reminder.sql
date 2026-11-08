CREATE TABLE "reminder" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"enabled" boolean,
	"local_time" text,
	"time_zone" text,
	"email" text,
	"push_endpoint" text,
	"push_p256dh" text,
	"push_auth" text,
	"last_sent_on" date,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_local_time_valid" CHECK ("reminder"."local_time" ~ '^([01]\d|2[0-3]):(00|15|30|45)$'),
	CONSTRAINT "reminder_settings_all_or_none" CHECK (("reminder"."enabled" is null) = ("reminder"."local_time" is null) and ("reminder"."enabled" is null) = ("reminder"."time_zone" is null)),
	CONSTRAINT "reminder_push_all_or_none" CHECK (("reminder"."push_endpoint" is null) = ("reminder"."push_p256dh" is null) and ("reminder"."push_endpoint" is null) = ("reminder"."push_auth" is null))
);
--> statement-breakpoint
ALTER TABLE "reminder" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- The app reads and writes its own row (policies below) and keeps it until its user goes (the
-- cascade runs as the table owner). The reminder sender runs as the table owner, which sees every row.
ALTER TABLE "reminder" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "reminder" TO stamina_app;--> statement-breakpoint
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "reminder_owner_select" ON "reminder" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "reminder_owner_insert" ON "reminder" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "reminder_owner_update" ON "reminder" AS PERMISSIVE FOR UPDATE TO "stamina_app" USING (user_id = app_user_id()::uuid) WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "reminder_owner_delete" ON "reminder" AS PERMISSIVE FOR DELETE TO "stamina_app" USING (user_id = app_user_id()::uuid);