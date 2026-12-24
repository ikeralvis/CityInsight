CREATE TABLE "dataset" (
	"key" text PRIMARY KEY NOT NULL,
	"features" jsonb NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL
);
