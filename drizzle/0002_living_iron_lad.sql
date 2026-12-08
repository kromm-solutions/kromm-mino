ALTER TYPE "public"."request_category" RENAME TO "request_category_legacy";--> statement-breakpoint
CREATE TYPE "public"."case_category_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."case_group" AS ENUM('administration', 'finance', 'security', 'all');--> statement-breakpoint
CREATE TYPE "public"."request_activity_type" AS ENUM('created', 'status_changed', 'assignee_changed', 'commented');--> statement-breakpoint
CREATE TYPE "public"."announcement_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."reservation_block_mode" AS ENUM('hourly', 'predefined');--> statement-breakpoint
CREATE TYPE "public"."reservation_status" AS ENUM('pending', 'approved', 'rejected', 'expired', 'cancelled', 'completed');--> statement-breakpoint
CREATE TYPE "public"."space_day_mode" AS ENUM('closed', 'free_use', 'available');--> statement-breakpoint
CREATE TYPE "public"."parking_audit_action" AS ENUM('building_created', 'space_created', 'space_status_changed', 'assignment_created', 'assignment_ended');--> statement-breakpoint
CREATE TYPE "public"."parking_space_status" AS ENUM('operational', 'out_of_service');--> statement-breakpoint
CREATE TYPE "public"."committee_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."mail_encryption" AS ENUM('none', 'ssl', 'starttls');--> statement-breakpoint
CREATE TYPE "public"."mail_provider" AS ENUM('smtp', 'sendgrid', 'mailgun', 'postmark');--> statement-breakpoint
CREATE TYPE "public"."mailing_list_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."message_campaign_status" AS ENUM('pending', 'processing', 'partial', 'complete', 'needs_reconciliation', 'provider_unconfigured');--> statement-breakpoint
CREATE TYPE "public"."message_recipient_status" AS ENUM('pending', 'processing', 'accepted', 'delivered', 'failed', 'needs_reconciliation');--> statement-breakpoint
CREATE TYPE "public"."message_template_status" AS ENUM('active', 'archived');--> statement-breakpoint
ALTER TYPE "public"."membership_role" ADD VALUE 'finance' BEFORE 'resident';--> statement-breakpoint
ALTER TYPE "public"."membership_role" ADD VALUE 'security' BEFORE 'resident';--> statement-breakpoint
CREATE TABLE "request_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"actor_user_id" text NOT NULL,
	"type" "request_activity_type" NOT NULL,
	"is_internal" boolean DEFAULT false NOT NULL,
	"from_status" "request_status",
	"to_status" "request_status",
	"from_assignee_membership_id" uuid,
	"to_assignee_membership_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"group" "case_group" NOT NULL,
	"is_internal" boolean DEFAULT false NOT NULL,
	"status" "case_category_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "announcement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"author_user_id" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" text NOT NULL,
	"status" "announcement_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "condominium_holiday" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"day" date NOT NULL,
	"name" varchar(120) NOT NULL,
	"blocks_reservations" boolean DEFAULT true NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservable_space_block" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"schedule_id" uuid NOT NULL,
	"opens_at" time NOT NULL,
	"closes_at" time NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservable_space_policy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"timezone" varchar(80) NOT NULL,
	"block_mode" "reservation_block_mode" NOT NULL,
	"min_duration_minutes" integer NOT NULL,
	"max_duration_minutes" integer NOT NULL,
	"max_people" integer NOT NULL,
	"physical_capacity" integer NOT NULL,
	"max_concurrent_people" integer NOT NULL,
	"max_reservations_per_branch_per_day" integer NOT NULL,
	"max_reservations_per_branch_per_week" integer NOT NULL,
	"max_reservations_per_year" integer NOT NULL,
	"min_minutes_between_starts" integer NOT NULL,
	"max_reservations_per_slot" integer NOT NULL,
	"requires_approval" boolean NOT NULL,
	"allow_holiday_bookings" boolean DEFAULT false NOT NULL,
	"terms" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservable_space_schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"policy_id" uuid NOT NULL,
	"day_of_week" integer NOT NULL,
	"mode" "space_day_mode" NOT NULL,
	"opens_at" time,
	"closes_at" time
);
--> statement-breakpoint
CREATE TABLE "reservable_space" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"name" varchar(120) NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT false NOT NULL,
	"current_policy_version" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"policy_version" integer NOT NULL,
	"created_by_user_id" text NOT NULL,
	"reviewed_by_user_id" text,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone NOT NULL,
	"attendee_count" integer NOT NULL,
	"note" text,
	"accepted_terms" text NOT NULL,
	"terms_accepted_at" timestamp with time zone NOT NULL,
	"status" "reservation_status" DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"parking_space_id" uuid NOT NULL,
	"filial_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"assigned_by_user_id" text NOT NULL,
	"ended_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_audit_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"parking_space_id" uuid,
	"actor_user_id" text NOT NULL,
	"action" "parking_audit_action" NOT NULL,
	"details" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_building" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parking_space" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"building_id" uuid NOT NULL,
	"code" varchar(40) NOT NULL,
	"status" "parking_space_status" DEFAULT 'operational' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "committee_membership" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"committee_id" uuid NOT NULL,
	"unit_membership_id" uuid NOT NULL,
	"valid_from" timestamp with time zone DEFAULT now() NOT NULL,
	"valid_until" timestamp with time zone,
	"granted_by_user_id" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "committee" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"administrative_reports" boolean DEFAULT false NOT NULL,
	"financial_reports" boolean DEFAULT false NOT NULL,
	"status" "committee_status" DEFAULT 'active' NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "condominium_mail_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"provider" "mail_provider" NOT NULL,
	"from_name" varchar(120) NOT NULL,
	"from_email" varchar(254) NOT NULL,
	"host" varchar(255),
	"port" integer,
	"encryption" "mail_encryption" DEFAULT 'starttls' NOT NULL,
	"username" varchar(255),
	"credential_reference" text,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mailing_list_member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"list_version_id" uuid NOT NULL,
	"condominium_membership_id" uuid NOT NULL,
	"unit_membership_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mailing_list_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"list_key" uuid NOT NULL,
	"condominium_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"version" integer NOT NULL,
	"status" "mailing_list_status" DEFAULT 'active' NOT NULL,
	"is_current" boolean DEFAULT true NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_campaign" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"preview_id" uuid,
	"list_version_id" uuid,
	"template_version_id" uuid NOT NULL,
	"template_version" integer NOT NULL,
	"subject_template" varchar(200) NOT NULL,
	"body_template" text NOT NULL,
	"status" "message_campaign_status" DEFAULT 'provider_unconfigured' NOT NULL,
	"idempotency_key" varchar(120) NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"retry_of_campaign_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_preview" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"list_version_id" uuid,
	"template_version_id" uuid NOT NULL,
	"selection" jsonb NOT NULL,
	"resolutions" jsonb NOT NULL,
	"recipients" jsonb NOT NULL,
	"subject_template" varchar(200) NOT NULL,
	"body_template" text NOT NULL,
	"snapshot_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_recipient" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"recipient_key" varchar(64) NOT NULL,
	"email" varchar(254) NOT NULL,
	"recipient_name" varchar(120) NOT NULL,
	"filial_code" varchar(40),
	"subject_snapshot" varchar(200) NOT NULL,
	"body_snapshot" text NOT NULL,
	"status" "message_recipient_status" DEFAULT 'pending' NOT NULL,
	"provider_message_id" varchar(255),
	"error_code" varchar(120),
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"last_attempt_at" timestamp with time zone,
	"retry_of_recipient_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_template_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_key" uuid NOT NULL,
	"condominium_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"version" integer NOT NULL,
	"subject" varchar(200) NOT NULL,
	"body" text NOT NULL,
	"status" "message_template_status" DEFAULT 'active' NOT NULL,
	"is_current" boolean DEFAULT true NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "condominium_membership_unique_idx";--> statement-breakpoint
DROP INDEX "unit_membership_unique_idx";--> statement-breakpoint
ALTER TABLE "condominium_membership" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "condominium_membership" ADD COLUMN "revoked_by_user_id" text;--> statement-breakpoint
ALTER TABLE "request" ADD COLUMN "assignee_membership_id" uuid;--> statement-breakpoint
ALTER TABLE "request" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD COLUMN "valid_from" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD COLUMN "valid_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD COLUMN "revoked_by_user_id" text;--> statement-breakpoint
ALTER TABLE "request_activity" ADD CONSTRAINT "request_activity_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_activity" ADD CONSTRAINT "request_activity_request_id_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_activity" ADD CONSTRAINT "request_activity_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_activity" ADD CONSTRAINT "request_activity_from_assignee_membership_id_condominium_membership_id_fk" FOREIGN KEY ("from_assignee_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_activity" ADD CONSTRAINT "request_activity_to_assignee_membership_id_condominium_membership_id_fk" FOREIGN KEY ("to_assignee_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_category" ADD CONSTRAINT "request_category_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "request_category" ("condominium_id", "name", "group", "is_internal")
SELECT DISTINCT
	"condominium_id",
	CASE "category"::text
		WHEN 'maintenance' THEN 'Mantenimiento'
		WHEN 'security' THEN 'Seguridad'
		WHEN 'cleaning' THEN 'Limpieza'
		WHEN 'common_area' THEN 'Área común'
		ELSE 'Otros'
	END,
	CASE "category"::text
		WHEN 'security' THEN 'security'::"case_group"
		WHEN 'other' THEN 'all'::"case_group"
		ELSE 'administration'::"case_group"
	END,
	false
FROM "request";--> statement-breakpoint
UPDATE "request" AS r
SET "category_id" = c."id"
FROM "request_category" AS c
WHERE c."condominium_id" = r."condominium_id"
	AND c."name" = CASE r."category"::text
		WHEN 'maintenance' THEN 'Mantenimiento'
		WHEN 'security' THEN 'Seguridad'
		WHEN 'cleaning' THEN 'Limpieza'
		WHEN 'common_area' THEN 'Área común'
		ELSE 'Otros'
	END;--> statement-breakpoint
INSERT INTO "request_category" ("condominium_id", "name", "group")
SELECT co."id", defaults."name", defaults."group"::"case_group"
FROM "condominium" AS co
CROSS JOIN (VALUES
	('Mantenimiento', 'administration'),
	('Seguridad', 'security'),
	('Finanzas', 'finance'),
	('Áreas comunes', 'administration'),
	('Otros', 'all')
) AS defaults("name", "group")
WHERE NOT EXISTS (
	SELECT 1
	FROM "request_category" AS existing
	WHERE existing."condominium_id" = co."id"
		AND existing."name" = defaults."name"
);--> statement-breakpoint
ALTER TABLE "request" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_author_user_id_user_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_holiday" ADD CONSTRAINT "condominium_holiday_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_holiday" ADD CONSTRAINT "condominium_holiday_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space_block" ADD CONSTRAINT "reservable_space_block_schedule_id_reservable_space_schedule_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."reservable_space_schedule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space_policy" ADD CONSTRAINT "reservable_space_policy_space_id_reservable_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."reservable_space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space_policy" ADD CONSTRAINT "reservable_space_policy_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space_schedule" ADD CONSTRAINT "reservable_space_schedule_policy_id_reservable_space_policy_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."reservable_space_policy"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space" ADD CONSTRAINT "reservable_space_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservable_space" ADD CONSTRAINT "reservable_space_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_space_id_reservable_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."reservable_space"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_unit_id_condominium_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."condominium_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_policy_id_reservable_space_policy_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."reservable_space_policy"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_assignment" ADD CONSTRAINT "parking_assignment_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_assignment" ADD CONSTRAINT "parking_assignment_parking_space_id_parking_space_id_fk" FOREIGN KEY ("parking_space_id") REFERENCES "public"."parking_space"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_assignment" ADD CONSTRAINT "parking_assignment_filial_id_condominium_unit_id_fk" FOREIGN KEY ("filial_id") REFERENCES "public"."condominium_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_assignment" ADD CONSTRAINT "parking_assignment_assigned_by_user_id_user_id_fk" FOREIGN KEY ("assigned_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_assignment" ADD CONSTRAINT "parking_assignment_ended_by_user_id_user_id_fk" FOREIGN KEY ("ended_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_audit_event" ADD CONSTRAINT "parking_audit_event_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_audit_event" ADD CONSTRAINT "parking_audit_event_parking_space_id_parking_space_id_fk" FOREIGN KEY ("parking_space_id") REFERENCES "public"."parking_space"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_audit_event" ADD CONSTRAINT "parking_audit_event_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_building" ADD CONSTRAINT "parking_building_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_space" ADD CONSTRAINT "parking_space_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parking_space" ADD CONSTRAINT "parking_space_building_id_parking_building_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."parking_building"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee_membership" ADD CONSTRAINT "committee_membership_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee_membership" ADD CONSTRAINT "committee_membership_committee_id_committee_id_fk" FOREIGN KEY ("committee_id") REFERENCES "public"."committee"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee_membership" ADD CONSTRAINT "committee_membership_unit_membership_id_unit_membership_id_fk" FOREIGN KEY ("unit_membership_id") REFERENCES "public"."unit_membership"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee_membership" ADD CONSTRAINT "committee_membership_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee_membership" ADD CONSTRAINT "committee_membership_revoked_by_user_id_user_id_fk" FOREIGN KEY ("revoked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee" ADD CONSTRAINT "committee_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "committee" ADD CONSTRAINT "committee_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_mail_settings" ADD CONSTRAINT "condominium_mail_settings_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_mail_settings" ADD CONSTRAINT "condominium_mail_settings_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mailing_list_member" ADD CONSTRAINT "mailing_list_member_list_version_id_mailing_list_version_id_fk" FOREIGN KEY ("list_version_id") REFERENCES "public"."mailing_list_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mailing_list_member" ADD CONSTRAINT "mailing_list_member_condominium_membership_id_condominium_membership_id_fk" FOREIGN KEY ("condominium_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mailing_list_member" ADD CONSTRAINT "mailing_list_member_unit_membership_id_unit_membership_id_fk" FOREIGN KEY ("unit_membership_id") REFERENCES "public"."unit_membership"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mailing_list_version" ADD CONSTRAINT "mailing_list_version_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mailing_list_version" ADD CONSTRAINT "mailing_list_version_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_preview_id_message_preview_id_fk" FOREIGN KEY ("preview_id") REFERENCES "public"."message_preview"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_list_version_id_mailing_list_version_id_fk" FOREIGN KEY ("list_version_id") REFERENCES "public"."mailing_list_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_template_version_id_message_template_version_id_fk" FOREIGN KEY ("template_version_id") REFERENCES "public"."message_template_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_campaign" ADD CONSTRAINT "message_campaign_retry_of_campaign_id_message_campaign_id_fk" FOREIGN KEY ("retry_of_campaign_id") REFERENCES "public"."message_campaign"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_preview" ADD CONSTRAINT "message_preview_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_preview" ADD CONSTRAINT "message_preview_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_preview" ADD CONSTRAINT "message_preview_list_version_id_mailing_list_version_id_fk" FOREIGN KEY ("list_version_id") REFERENCES "public"."mailing_list_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_preview" ADD CONSTRAINT "message_preview_template_version_id_message_template_version_id_fk" FOREIGN KEY ("template_version_id") REFERENCES "public"."message_template_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_recipient" ADD CONSTRAINT "message_recipient_campaign_id_message_campaign_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."message_campaign"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_recipient" ADD CONSTRAINT "message_recipient_retry_of_recipient_id_message_recipient_id_fk" FOREIGN KEY ("retry_of_recipient_id") REFERENCES "public"."message_recipient"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_template_version" ADD CONSTRAINT "message_template_version_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_template_version" ADD CONSTRAINT "message_template_version_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "request_activity_request_created_idx" ON "request_activity" USING btree ("request_id","created_at");--> statement-breakpoint
CREATE INDEX "request_activity_condominium_idx" ON "request_activity" USING btree ("condominium_id");--> statement-breakpoint
CREATE UNIQUE INDEX "request_category_name_unique_idx" ON "request_category" USING btree ("condominium_id","name");--> statement-breakpoint
CREATE INDEX "request_category_group_idx" ON "request_category" USING btree ("condominium_id","group");--> statement-breakpoint
CREATE INDEX "announcement_condominium_created_idx" ON "announcement" USING btree ("condominium_id","created_at");--> statement-breakpoint
CREATE INDEX "announcement_condominium_visibility_idx" ON "announcement" USING btree ("condominium_id","status","published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_holiday_day_unique_idx" ON "condominium_holiday" USING btree ("condominium_id","day");--> statement-breakpoint
CREATE INDEX "condominium_holiday_condominium_idx" ON "condominium_holiday" USING btree ("condominium_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reservable_space_block_start_unique_idx" ON "reservable_space_block" USING btree ("schedule_id","opens_at");--> statement-breakpoint
CREATE INDEX "reservable_space_block_schedule_idx" ON "reservable_space_block" USING btree ("schedule_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reservable_space_policy_version_unique_idx" ON "reservable_space_policy" USING btree ("space_id","version");--> statement-breakpoint
CREATE INDEX "reservable_space_policy_space_idx" ON "reservable_space_policy" USING btree ("space_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reservable_space_schedule_day_unique_idx" ON "reservable_space_schedule" USING btree ("policy_id","day_of_week");--> statement-breakpoint
CREATE INDEX "reservable_space_schedule_policy_idx" ON "reservable_space_schedule" USING btree ("policy_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reservable_space_name_condominium_unique_idx" ON "reservable_space" USING btree ("condominium_id","name");--> statement-breakpoint
CREATE INDEX "reservable_space_condominium_idx" ON "reservable_space" USING btree ("condominium_id");--> statement-breakpoint
CREATE INDEX "reservation_space_time_idx" ON "reservation" USING btree ("space_id","start_at","end_at");--> statement-breakpoint
CREATE INDEX "reservation_branch_time_idx" ON "reservation" USING btree ("unit_id","start_at","status");--> statement-breakpoint
CREATE INDEX "reservation_condominium_created_idx" ON "reservation" USING btree ("condominium_id","created_at");--> statement-breakpoint
CREATE INDEX "reservation_creator_idx" ON "reservation" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "parking_assignment_space_period_idx" ON "parking_assignment" USING btree ("parking_space_id","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "parking_assignment_condominium_idx" ON "parking_assignment" USING btree ("condominium_id");--> statement-breakpoint
CREATE INDEX "parking_assignment_filial_idx" ON "parking_assignment" USING btree ("filial_id");--> statement-breakpoint
CREATE INDEX "parking_audit_condominium_created_idx" ON "parking_audit_event" USING btree ("condominium_id","created_at");--> statement-breakpoint
CREATE INDEX "parking_audit_space_idx" ON "parking_audit_event" USING btree ("parking_space_id");--> statement-breakpoint
CREATE UNIQUE INDEX "parking_building_name_unique_idx" ON "parking_building" USING btree ("condominium_id","name");--> statement-breakpoint
CREATE INDEX "parking_building_condominium_idx" ON "parking_building" USING btree ("condominium_id");--> statement-breakpoint
CREATE UNIQUE INDEX "parking_space_building_code_unique_idx" ON "parking_space" USING btree ("building_id","code");--> statement-breakpoint
CREATE INDEX "parking_space_condominium_idx" ON "parking_space" USING btree ("condominium_id");--> statement-breakpoint
CREATE INDEX "parking_space_building_idx" ON "parking_space" USING btree ("building_id");--> statement-breakpoint
CREATE INDEX "committee_membership_committee_validity_idx" ON "committee_membership" USING btree ("condominium_id","committee_id","valid_from","valid_until");--> statement-breakpoint
CREATE INDEX "committee_membership_unit_membership_idx" ON "committee_membership" USING btree ("condominium_id","unit_membership_id");--> statement-breakpoint
CREATE INDEX "committee_membership_granted_by_idx" ON "committee_membership" USING btree ("granted_by_user_id");--> statement-breakpoint
CREATE INDEX "committee_condominium_status_idx" ON "committee" USING btree ("condominium_id","status");--> statement-breakpoint
CREATE INDEX "committee_condominium_name_idx" ON "committee" USING btree ("condominium_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_mail_settings_condominium_unique_idx" ON "condominium_mail_settings" USING btree ("condominium_id");--> statement-breakpoint
CREATE INDEX "mailing_list_member_version_idx" ON "mailing_list_member" USING btree ("list_version_id");--> statement-breakpoint
CREATE INDEX "mailing_list_member_membership_idx" ON "mailing_list_member" USING btree ("condominium_membership_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mailing_list_version_key_unique_idx" ON "mailing_list_version" USING btree ("condominium_id","list_key","version");--> statement-breakpoint
CREATE UNIQUE INDEX "mailing_list_current_key_unique_idx" ON "mailing_list_version" USING btree ("condominium_id","list_key") WHERE "mailing_list_version"."is_current" = true;--> statement-breakpoint
CREATE INDEX "mailing_list_current_lookup_idx" ON "mailing_list_version" USING btree ("condominium_id","is_current","status");--> statement-breakpoint
CREATE UNIQUE INDEX "message_campaign_idempotency_unique_idx" ON "message_campaign" USING btree ("condominium_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "message_campaign_preview_unique_idx" ON "message_campaign" USING btree ("preview_id");--> statement-breakpoint
CREATE INDEX "message_campaign_condominium_created_idx" ON "message_campaign" USING btree ("condominium_id","created_at");--> statement-breakpoint
CREATE INDEX "message_campaign_retry_parent_idx" ON "message_campaign" USING btree ("retry_of_campaign_id");--> statement-breakpoint
CREATE INDEX "message_preview_owner_expiry_idx" ON "message_preview" USING btree ("condominium_id","created_by_user_id","expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "message_recipient_campaign_key_unique_idx" ON "message_recipient" USING btree ("campaign_id","recipient_key");--> statement-breakpoint
CREATE INDEX "message_recipient_retry_parent_idx" ON "message_recipient" USING btree ("retry_of_recipient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "message_recipient_retry_once_unique_idx" ON "message_recipient" USING btree ("retry_of_recipient_id") WHERE "message_recipient"."retry_of_recipient_id" is not null;--> statement-breakpoint
CREATE INDEX "message_recipient_campaign_status_idx" ON "message_recipient" USING btree ("campaign_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "message_template_version_key_unique_idx" ON "message_template_version" USING btree ("condominium_id","template_key","version");--> statement-breakpoint
CREATE UNIQUE INDEX "message_template_current_key_unique_idx" ON "message_template_version" USING btree ("condominium_id","template_key") WHERE "message_template_version"."is_current" = true;--> statement-breakpoint
CREATE INDEX "message_template_current_lookup_idx" ON "message_template_version" USING btree ("condominium_id","is_current","status");--> statement-breakpoint
ALTER TABLE "condominium_membership" ADD CONSTRAINT "condominium_membership_revoked_by_user_id_user_id_fk" FOREIGN KEY ("revoked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request" ADD CONSTRAINT "request_assignee_membership_id_condominium_membership_id_fk" FOREIGN KEY ("assignee_membership_id") REFERENCES "public"."condominium_membership"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request" ADD CONSTRAINT "request_category_id_request_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."request_category"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_membership" ADD CONSTRAINT "unit_membership_revoked_by_user_id_user_id_fk" FOREIGN KEY ("revoked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_membership_active_unique_idx" ON "condominium_membership" USING btree ("condominium_id","user_id") WHERE "condominium_membership"."revoked_at" IS NULL;--> statement-breakpoint
CREATE INDEX "request_assignee_idx" ON "request" USING btree ("assignee_membership_id");--> statement-breakpoint
CREATE INDEX "request_category_idx" ON "request" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "unit_membership_unit_condominium_membership_idx" ON "unit_membership" USING btree ("unit_id","condominium_membership_id");--> statement-breakpoint
ALTER TABLE "request" DROP COLUMN "category";--> statement-breakpoint
DROP TYPE "public"."request_category_legacy";
