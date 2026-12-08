CREATE TYPE "public"."condominium_invitation_event_type" AS ENUM('created', 'resent', 'sent', 'provider_unconfigured', 'delivery_failed', 'delivery_uncertain', 'accepted', 'already_member', 'revoked', 'expired');--> statement-breakpoint
CREATE TYPE "public"."condominium_invitation_status" AS ENUM('pending', 'provider_unconfigured', 'delivery_failed', 'delivery_uncertain', 'accepted', 'already_member', 'revoked', 'expired');--> statement-breakpoint
CREATE TABLE "condominium_invitation_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"actor_user_id" text,
	"type" "condominium_invitation_event_type" NOT NULL,
	"error_code" varchar(120),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "condominium_invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"condominium_id" uuid NOT NULL,
	"email" varchar(254) NOT NULL,
	"role" "membership_role" NOT NULL,
	"invited_by_user_id" text NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"status" "condominium_invitation_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_sent_at" timestamp with time zone,
	"accepted_by_user_id" text,
	"accepted_at" timestamp with time zone,
	"revoked_by_user_id" text,
	"revoked_at" timestamp with time zone,
	"delivery_error_code" varchar(120),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "condominium_invitation_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "condominium_invitation_event" ADD CONSTRAINT "condominium_invitation_event_invitation_id_condominium_invitation_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."condominium_invitation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_invitation_event" ADD CONSTRAINT "condominium_invitation_event_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_invitation" ADD CONSTRAINT "condominium_invitation_condominium_id_condominium_id_fk" FOREIGN KEY ("condominium_id") REFERENCES "public"."condominium"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_invitation" ADD CONSTRAINT "condominium_invitation_invited_by_user_id_user_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_invitation" ADD CONSTRAINT "condominium_invitation_accepted_by_user_id_user_id_fk" FOREIGN KEY ("accepted_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "condominium_invitation" ADD CONSTRAINT "condominium_invitation_revoked_by_user_id_user_id_fk" FOREIGN KEY ("revoked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "condominium_invitation_event_history_idx" ON "condominium_invitation_event" USING btree ("invitation_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "condominium_invitation_active_email_unique_idx" ON "condominium_invitation" USING btree ("condominium_id","email") WHERE "condominium_invitation"."status" IN ('pending', 'provider_unconfigured', 'delivery_failed', 'delivery_uncertain');--> statement-breakpoint
CREATE INDEX "condominium_invitation_condominium_status_idx" ON "condominium_invitation" USING btree ("condominium_id","status","created_at");