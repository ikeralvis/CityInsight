CREATE TYPE "public"."urgency" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TABLE "password_token" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "photo_key" text;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "author_id" uuid;--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "observed_urgency" "urgency";--> statement-breakpoint
ALTER TABLE "report" ADD COLUMN "action_taken" text;--> statement-breakpoint
ALTER TABLE "password_token" ADD CONSTRAINT "password_token_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report" ADD CONSTRAINT "report_author_id_app_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."app_user"("id") ON DELETE no action ON UPDATE no action;