CREATE TYPE "public"."unit_member_role" AS ENUM('owner', 'resident', 'tenant');--> statement-breakpoint
CREATE TABLE "condominium_unit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"building" varchar(80) DEFAULT 'Principal' NOT NULL,
	"number" varchar(40) NOT NULL,
	"floor" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unit_membership" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" uuid NOT NULL,
	"condominium_membership_id" uuid NOT NULL,
	"role" "unit_member_role" DEFAULT 'resident' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "request" ADD COLUMN "unit_id" uuid;--> statement-breakpoint
ALTER TABLE "condominium_unit" ADD CONSTRAINT "condominium_unit_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD CONSTRAINT "unit_membership_unit_id_condominium_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."condominium_unit"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD CONSTRAINT "unit_membership_condominium_membership_id_condominium_membership_id_fk" FOREIGN KEY ("condominium_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_unit_location_unique_idx" ON "condominium_unit" USING btree ("condominium_id","building","number");--> statement-breakpoint
CREATE INDEX "condominium_unit_condominium_idx" ON "condominium_unit" USING btree ("condominium_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unit_membership_unique_idx" ON "unit_membership" USING btree ("unit_id","condominium_membership_id");--> statement-breakpoint
CREATE INDEX "unit_membership_condominium_membership_idx" ON "unit_membership" USING btree ("condominium_membership_id");--> statement-breakpoint
ALTER TABLE "request" ADD CONSTRAINT "request_unit_id_condominium_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."condominium_unit"("id") ON DELETE set null ON UPDATE no action;