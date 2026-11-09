CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"message" text,
	"would_pay" boolean,
	"nps" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_kind_valid" CHECK ("feedback"."kind" in ('comment', 'week4')),
	CONSTRAINT "feedback_message_valid" CHECK ("feedback"."message" is null or char_length("feedback"."message") between 1 and 2000),
	CONSTRAINT "feedback_nps_valid" CHECK ("feedback"."nps" is null or "feedback"."nps" between 0 and 10),
	CONSTRAINT "feedback_shape_valid" CHECK (("feedback"."kind" = 'comment' and "feedback"."message" is not null and "feedback"."would_pay" is null and "feedback"."nps" is null) or ("feedback"."kind" = 'week4' and "feedback"."would_pay" is not null and "feedback"."nps" is not null))
);
--> statement-breakpoint
ALTER TABLE "feedback" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Append-only like `checkin`: the app reads and inserts its own rows (policies below), never
-- rewrites or deletes them. Rows go only when their user does (the cascade runs as the table owner).
ALTER TABLE "feedback" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
GRANT SELECT, INSERT ON "feedback" TO stamina_app;--> statement-breakpoint
-- Invites issued by a person (ticket 21): the app may also read when and by whom a code was made
-- and insert codes issued by itself (policy `invite_app_issue`); `redeemed_*` stay unwritable on insert.
GRANT SELECT ("issuer", "created_at") ON "invite" TO stamina_app;--> statement-breakpoint
GRANT INSERT ("code", "issuer") ON "invite" TO stamina_app;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_one_week4_per_user" ON "feedback" USING btree ("user_id") WHERE "feedback"."kind" = 'week4';--> statement-breakpoint
CREATE INDEX "feedback_user" ON "feedback" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "invite_app_issue" ON "invite" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (issuer = app_user_id()::uuid and redeemed_at is null and redeemed_by is null);--> statement-breakpoint
CREATE POLICY "feedback_owner_select" ON "feedback" AS PERMISSIVE FOR SELECT TO "stamina_app" USING (user_id = app_user_id()::uuid);--> statement-breakpoint
CREATE POLICY "feedback_owner_insert" ON "feedback" AS PERMISSIVE FOR INSERT TO "stamina_app" WITH CHECK (user_id = app_user_id()::uuid);--> statement-breakpoint
ALTER POLICY "invite_app_select" ON "invite" TO stamina_app USING (redeemed_at is null or redeemed_by = app_user_id()::uuid or issuer = app_user_id()::uuid);
