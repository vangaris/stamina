CREATE TABLE "change_set" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"trigger" text NOT NULL,
	"scope" text NOT NULL,
	"rule_ids" text[] NOT NULL,
	"rules_version" integer NOT NULL,
	"inputs_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "change_set_trigger_valid" CHECK ("change_set"."trigger" in ('unplanned-activity', 'poor-checkin', 'sore-area', 'deload-load', 'deload-checkins', 'deload-effort', 'repeat-week', 'restart-block')),
	CONSTRAINT "change_set_scope_valid" CHECK ("change_set"."scope" in ('day', 'week', 'program')),
	CONSTRAINT "change_set_rules_version_positive" CHECK ("change_set"."rules_version" >= 1),
	CONSTRAINT "change_set_inputs_hash_valid" CHECK ("change_set"."inputs_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "change_set" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Append-only like `adaptation`: the app reads and inserts its own rows (policies below), never
-- rewrites or deletes them. Rows go only when their user does (the cascade runs as the table owner).
ALTER TABLE "change_set" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT ON "change_set" TO stamina_app;--> statement-breakpoint
CREATE TABLE "change_set_item" (
	"change_set_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"kind" text NOT NULL,
	"ref_id" uuid NOT NULL,
	CONSTRAINT "change_set_item_change_set_id_sequence_pk" PRIMARY KEY("change_set_id","sequence"),
	CONSTRAINT "change_set_item_kind_valid" CHECK ("change_set_item"."kind" in ('session-revision')),
	CONSTRAINT "change_set_item_sequence_valid" CHECK ("change_set_item"."sequence" >= 0)
);
--> statement-breakpoint
ALTER TABLE "change_set_item" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Append-only like `adaptation`: the app reads and inserts its own rows (policies below), never
-- rewrites or deletes them. Rows go only when their user does (the cascade runs as the table owner).
ALTER TABLE "change_set_item" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT ON "change_set_item" TO stamina_app;--> statement-breakpoint
CREATE TABLE "change_set_undo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"change_set_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "change_set_undo_change_set_id_unique" UNIQUE("change_set_id")
);
--> statement-breakpoint
ALTER TABLE "change_set_undo" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Append-only like `adaptation`: the app reads and inserts its own rows (policies below), never
-- rewrites or deletes them. Rows go only when their user does (the cascade runs as the table owner).
ALTER TABLE "change_set_undo" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT ON "change_set_undo" TO stamina_app;--> statement-breakpoint
ALTER TABLE "change_set" ADD CONSTRAINT "change_set_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_set_item" ADD CONSTRAINT "change_set_item_change_set_id_change_set_id_fk" FOREIGN KEY ("change_set_id") REFERENCES "public"."change_set"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_set_item" ADD CONSTRAINT "change_set_item_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_set_undo" ADD CONSTRAINT "change_set_undo_change_set_id_change_set_id_fk" FOREIGN KEY ("change_set_id") REFERENCES "public"."change_set"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_set_undo" ADD CONSTRAINT "change_set_undo_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "change_set_user_created" ON "change_set" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE POLICY "change_set_owner_select" ON "change_set" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "change_set_owner_insert" ON "change_set" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "change_set_item_owner_select" ON "change_set_item" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "change_set_item_owner_insert" ON "change_set_item" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "change_set_undo_owner_select" ON "change_set_undo" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "change_set_undo_owner_insert" ON "change_set_undo" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);