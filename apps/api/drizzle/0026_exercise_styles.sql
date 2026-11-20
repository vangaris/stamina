ALTER TABLE "exercise" DROP CONSTRAINT "exercise_source_valid";--> statement-breakpoint
ALTER TABLE "exercise" DROP CONSTRAINT "exercise_licence_valid";--> statement-breakpoint
ALTER TABLE "exercise" ADD COLUMN "styles" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_styles_valid" CHECK ("exercise"."styles" <@ ARRAY['simple-gym', 'crossfit', 'calisthenics', 'weightlifting', 'hyrox']::text[]);--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_source_valid" CHECK ("exercise"."source" in ('free-exercise-db', 'stamina'));--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_licence_valid" CHECK ("exercise"."licence" in ('Unlicense', 'own'));