CREATE TYPE "public"."condominium_file_kind" AS ENUM('folder', 'file');--> statement-breakpoint
CREATE TABLE "condominium_file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"parent_id" uuid,
	"kind" "condominium_file_kind" NOT NULL,
	"name" varchar(255) NOT NULL,
	"extension" varchar(32) DEFAULT '' NOT NULL,
	"mime_type" varchar(180) DEFAULT 'application/octet-stream' NOT NULL,
	"size_bytes" bigint DEFAULT 0 NOT NULL,
	"storage_key" text,
	"owner_membership_id" uuid,
	"created_by_user_id" text NOT NULL,
	"updated_by_user_id" text NOT NULL,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"trashed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "condominium" ADD COLUMN "storage_limit_override_bytes" bigint;--> statement-breakpoint
ALTER TABLE "plan" ADD COLUMN "max_storage_bytes" bigint;--> statement-breakpoint
ALTER TABLE "condominium_file" ADD CONSTRAINT "condominium_file_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_file" ADD CONSTRAINT "condominium_file_parent_id_condominium_file_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."condominium_file"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_file" ADD CONSTRAINT "condominium_file_owner_membership_id_condominium_membership_id_fk" FOREIGN KEY ("owner_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_file" ADD CONSTRAINT "condominium_file_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_file" ADD CONSTRAINT "condominium_file_updated_by_user_id_user_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "condominium_file_condo_parent_idx" ON "condominium_file" USING btree ("condominium_id","parent_id");--> statement-breakpoint
CREATE INDEX "condominium_file_condo_trashed_idx" ON "condominium_file" USING btree ("condominium_id","trashed_at");--> statement-breakpoint
CREATE INDEX "condominium_file_condo_favorite_idx" ON "condominium_file" USING btree ("condominium_id","is_favorite");--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_file_active_name_unique_idx" ON "condominium_file" USING btree ("condominium_id",COALESCE("parent_id", '00000000-0000-0000-0000-000000000000'::uuid),LOWER("name")) WHERE "condominium_file"."trashed_at" IS NULL;