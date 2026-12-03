CREATE TYPE "public"."condominium_unit_status" AS ENUM('active', 'inactive');--> statement-breakpoint
ALTER TABLE "condominium_unit" ADD COLUMN "code" varchar(120);--> statement-breakpoint
UPDATE "condominium_unit" SET "code" = 'U-' || "id"::text;--> statement-breakpoint
ALTER TABLE "condominium_unit" ALTER COLUMN "code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "condominium_unit" ADD COLUMN "area" numeric(12, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "condominium_unit" ADD COLUMN "coefficient" numeric(13, 10) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "condominium_unit" ADD COLUMN "status" "condominium_unit_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_unit_code_unique_idx" ON "condominium_unit" USING btree ("condominium_id","code");
