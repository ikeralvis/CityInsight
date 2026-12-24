ALTER TABLE "report" ADD COLUMN "public_zone" text;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "public_note" text;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "published_by" uuid;--> statement-breakpoint
ALTER TABLE "report" ADD CONSTRAINT "report_published_by_app_user_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."app_user"("id") ON DELETE set null ON UPDATE no action;