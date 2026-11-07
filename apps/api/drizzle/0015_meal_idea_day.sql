CREATE TABLE "meal_idea_day" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"day_type" text NOT NULL,
	"inputs_hash" text NOT NULL,
	"ideas" jsonb NOT NULL,
	"model" text,
	"prompt_version" text NOT NULL,
	"another_count" smallint DEFAULT 0 NOT NULL,
	"claimed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meal_idea_day_user_id_date_pk" PRIMARY KEY("user_id","date"),
	CONSTRAINT "meal_idea_day_day_type_valid" CHECK ("meal_idea_day"."day_type" in ('rest', 'session', 'activity', 'hard-activity')),
	CONSTRAINT "meal_idea_day_another_count_valid" CHECK ("meal_idea_day"."another_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "meal_idea_day" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- The app reads, inserts and updates its own rows (policies below). It deletes only a claim that
-- no generation settled (`claimed_at` set); a settled day never goes, except with its user (the
-- cascade runs as the table owner).
ALTER TABLE "meal_idea_day" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "meal_idea_day" TO stamina_app;--> statement-breakpoint
ALTER TABLE "meal_idea_day" ADD CONSTRAINT "meal_idea_day_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "meal_idea_day_owner_select" ON "meal_idea_day" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "meal_idea_day_owner_insert" ON "meal_idea_day" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "meal_idea_day_owner_update" ON "meal_idea_day" AS PERMISSIVE FOR UPDATE TO "stamina_app" USING (user_id = app_user_id()::uuid) WITH CHECK (user_id = app_user_id()::uuid);
--> statement-breakpoint
CREATE POLICY "meal_idea_day_owner_delete_claim" ON "meal_idea_day" AS PERMISSIVE FOR DELETE TO "stamina_app" USING (user_id = app_user_id()::uuid AND claimed_at IS NOT NULL);