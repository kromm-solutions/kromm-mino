CREATE TYPE "public"."checklist_run_status" AS ENUM('in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."checklist_task_result" AS ENUM('unmarked', 'complete', 'incident');--> statement-breakpoint
CREATE TYPE "public"."checklist_version_status" AS ENUM('draft', 'active', 'retired');--> statement-breakpoint
CREATE TABLE "checklist_audit_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"actor_user_id" text NOT NULL,
	"entity_type" varchar(32) NOT NULL,
	"entity_id" uuid NOT NULL,
	"action" varchar(48) NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist_run_task" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"version_task_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"instructions" text,
	"result" "checklist_task_result" DEFAULT 'unmarked' NOT NULL,
	"incident_reason" text,
	"marked_by_user_id" text,
	"marked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"checklist_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"started_by_user_id" text NOT NULL,
	"status" "checklist_run_status" DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "checklist_version_task" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"instructions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"checklist_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"name" varchar(120) NOT NULL,
	"description" text,
	"status" "checklist_version_status" DEFAULT 'draft' NOT NULL,
	"created_by_user_id" text NOT NULL,
	"activated_by_user_id" text,
	"activated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"next_version" integer DEFAULT 1 NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "checklist_audit_event" ADD CONSTRAINT "checklist_audit_event_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_audit_event" ADD CONSTRAINT "checklist_audit_event_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run_task" ADD CONSTRAINT "checklist_run_task_run_id_checklist_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."checklist_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run_task" ADD CONSTRAINT "checklist_run_task_version_task_id_checklist_version_task_id_fk" FOREIGN KEY ("version_task_id") REFERENCES "public"."checklist_version_task"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run_task" ADD CONSTRAINT "checklist_run_task_marked_by_user_id_user_id_fk" FOREIGN KEY ("marked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run" ADD CONSTRAINT "checklist_run_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run" ADD CONSTRAINT "checklist_run_checklist_id_checklist_id_fk" FOREIGN KEY ("checklist_id") REFERENCES "public"."checklist"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run" ADD CONSTRAINT "checklist_run_version_id_checklist_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."checklist_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_run" ADD CONSTRAINT "checklist_run_started_by_user_id_user_id_fk" FOREIGN KEY ("started_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_version_task" ADD CONSTRAINT "checklist_version_task_version_id_checklist_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."checklist_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_version" ADD CONSTRAINT "checklist_version_checklist_id_checklist_id_fk" FOREIGN KEY ("checklist_id") REFERENCES "public"."checklist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_version" ADD CONSTRAINT "checklist_version_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist_version" ADD CONSTRAINT "checklist_version_activated_by_user_id_user_id_fk" FOREIGN KEY ("activated_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist" ADD CONSTRAINT "checklist_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checklist" ADD CONSTRAINT "checklist_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "checklist_audit_condominium_created_idx" ON "checklist_audit_event" USING btree ("condominium_id","created_at");--> statement-breakpoint
CREATE INDEX "checklist_audit_entity_idx" ON "checklist_audit_event" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "checklist_run_task_unique" ON "checklist_run_task" USING btree ("run_id","version_task_id");--> statement-breakpoint
CREATE INDEX "checklist_run_task_run_position_idx" ON "checklist_run_task" USING btree ("run_id","position");--> statement-breakpoint
CREATE INDEX "checklist_run_condominium_started_idx" ON "checklist_run" USING btree ("condominium_id","started_at");--> statement-breakpoint
CREATE INDEX "checklist_run_checklist_version_idx" ON "checklist_run" USING btree ("checklist_id","version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "checklist_version_task_position_unique" ON "checklist_version_task" USING btree ("version_id","position");--> statement-breakpoint
CREATE INDEX "checklist_version_task_version_idx" ON "checklist_version_task" USING btree ("version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "checklist_version_number_unique" ON "checklist_version" USING btree ("checklist_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "checklist_one_active_version_unique" ON "checklist_version" USING btree ("checklist_id") WHERE "checklist_version"."status" = 'active';--> statement-breakpoint
CREATE INDEX "checklist_version_status_idx" ON "checklist_version" USING btree ("checklist_id","status");--> statement-breakpoint
CREATE INDEX "checklist_condominium_created_idx" ON "checklist" USING btree ("condominium_id","created_at");