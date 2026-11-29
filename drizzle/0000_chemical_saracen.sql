CREATE TYPE "public"."item_status" AS ENUM('ACTIVE', 'REPAID', 'FOR_SALE', 'SOLD');--> statement-breakpoint
CREATE TYPE "public"."plan_type" AS ENUM('PLAN_A', 'PLAN_B');--> statement-breakpoint
CREATE TABLE "items" (
	"id" serial PRIMARY KEY NOT NULL,
	"status" "item_status" DEFAULT 'ACTIVE' NOT NULL,
	"item_name" text NOT NULL,
	"condition_notes" text NOT NULL,
	"image_data" text NOT NULL,
	"estimated_value" integer NOT NULL,
	"plan_type" "plan_type" NOT NULL,
	"days" integer NOT NULL,
	"due_date" timestamp with time zone NOT NULL,
	"cash_given" integer NOT NULL,
	"repayment_due" integer NOT NULL,
	"resale_price" integer,
	"customer_name" text NOT NULL,
	"student_id" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "items_status_idx" ON "items" USING btree ("status");--> statement-breakpoint
CREATE INDEX "items_due_date_idx" ON "items" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "items_status_due_date_idx" ON "items" USING btree ("status","due_date");