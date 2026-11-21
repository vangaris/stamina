CREATE TABLE "activity_cancel" (
	"activity_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_cancel_reason_valid" CHECK ("activity_cancel"."reason" in ('cancelled', 'played'))
);
--> statement-breakpoint
ALTER TABLE "activity_cancel" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Append-only like `adaptation`: the app reads and inserts its own rows (policies below), never
-- rewrites or deletes them. Rows go only with their Activity or their user (the cascades run as the table owner).
ALTER TABLE "activity_cancel" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT ON "activity_cancel" TO stamina_app;--> statement-breakpoint
ALTER TABLE "activity" DROP CONSTRAINT "activity_source_valid";--> statement-breakpoint
ALTER TABLE "activity" ADD COLUMN "event_kind" text;--> statement-breakpoint
ALTER TABLE "activity_cancel" ADD CONSTRAINT "activity_cancel_activity_id_activity_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_cancel" ADD CONSTRAINT "activity_cancel_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_event_kind_valid" CHECK (("activity"."source" = 'event') = ("activity"."event_kind" is not null) and ("activity"."event_kind" is null or "activity"."event_kind" in ('padel', 'competition', 'tournament', 'other')));--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_source_valid" CHECK ("activity"."source" in ('manual', 'event'));--> statement-breakpoint
CREATE POLICY "activity_cancel_owner_select" ON "activity_cancel" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "activity_cancel_owner_insert" ON "activity_cancel" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);