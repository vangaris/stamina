CREATE TABLE "exercise_like" (
	"user_id" uuid NOT NULL,
	"exercise_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercise_like_user_id_exercise_id_pk" PRIMARY KEY("user_id","exercise_id")
);
--> statement-breakpoint
ALTER TABLE "exercise_like" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- The app reads, adds and removes its own rows (policies below) and never rewrites them. Rows go
-- when their user or their exercise goes (the cascades run as the table owner).
ALTER TABLE "exercise_like" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON "exercise_like" TO stamina_app;--> statement-breakpoint
ALTER TABLE "exercise_like" ADD CONSTRAINT "exercise_like_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_like" ADD CONSTRAINT "exercise_like_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "exercise_like_owner_select" ON "exercise_like" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "exercise_like_owner_insert" ON "exercise_like" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "exercise_like_owner_delete" ON "exercise_like" AS PERMISSIVE FOR DELETE TO "stamina_app" USING (user_id = app_user_id()::uuid);