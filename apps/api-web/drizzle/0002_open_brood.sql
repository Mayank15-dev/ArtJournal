CREATE TYPE "public"."job_status" AS ENUM('queued', 'generating', 'succeeded', 'failed', 'superseded');--> statement-breakpoint
CREATE TABLE "wallpaper_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "job_status" DEFAULT 'queued' NOT NULL,
	"prompt" text NOT NULL,
	"negative_prompt" text DEFAULT '' NOT NULL,
	"model" text NOT NULL,
	"seed" integer NOT NULL,
	"blob_url" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "wallpaper_jobs" ADD CONSTRAINT "wallpaper_jobs_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallpaper_jobs" ADD CONSTRAINT "wallpaper_jobs_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wallpaper_jobs_entry_created_idx" ON "wallpaper_jobs" USING btree ("entry_id","created_at" DESC NULLS LAST);