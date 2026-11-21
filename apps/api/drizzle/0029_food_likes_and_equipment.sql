ALTER TABLE "profile" ADD COLUMN "liked_foods" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "equipment" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_liked_foods_valid" CHECK (cardinality("profile"."liked_foods") <= 10);--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_equipment_valid" CHECK ("profile"."equipment" <@ ARRAY['dumbbell', 'barbell', 'kettlebell', 'resistance-band', 'machine', 'pull-up-bar', 'bench', 'box', 'medicine-ball', 'foam-roller']::text[]);