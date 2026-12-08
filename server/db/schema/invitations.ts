import { relations, sql } from "drizzle-orm"
import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiums, membershipRole } from "./condominiums"

export const condominiumInvitationStatus = pgEnum(
  "condominium_invitation_status",
  [
    "pending",
    "provider_unconfigured",
    "delivery_failed",
    "delivery_uncertain",
    "accepted",
    "already_member",
    "revoked",
    "expired",
  ]
)

export const condominiumInvitationEventType = pgEnum(
  "condominium_invitation_event_type",
  [
    "created",
    "resent",
    "sent",
    "provider_unconfigured",
    "delivery_failed",
    "delivery_uncertain",
    "accepted",
    "already_member",
    "revoked",
    "expired",
  ]
)

export const condominiumInvitations = pgTable(
  "condominium_invitation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 254 }).notNull(),
    role: membershipRole("role").notNull(),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    status: condominiumInvitationStatus("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
    acceptedByUserId: text("accepted_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedByUserId: text("revoked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    deliveryErrorCode: varchar("delivery_error_code", { length: 120 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("condominium_invitation_active_email_unique_idx")
      .on(table.condominiumId, table.email)
      .where(
        sql`${table.status} IN ('pending', 'provider_unconfigured', 'delivery_failed', 'delivery_uncertain')`
      ),
    index("condominium_invitation_condominium_status_idx").on(
      table.condominiumId,
      table.status,
      table.createdAt
    ),
  ]
)

export const condominiumInvitationEvents = pgTable(
  "condominium_invitation_event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => condominiumInvitations.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    type: condominiumInvitationEventType("type").notNull(),
    errorCode: varchar("error_code", { length: 120 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("condominium_invitation_event_history_idx").on(
      table.invitationId,
      table.createdAt
    ),
  ]
)

export const condominiumInvitationRelations = relations(
  condominiumInvitations,
  ({ one, many }) => ({
    condominium: one(condominiums, {
      fields: [condominiumInvitations.condominiumId],
      references: [condominiums.id],
    }),
    invitedBy: one(user, {
      fields: [condominiumInvitations.invitedByUserId],
      references: [user.id],
      relationName: "invitationInvitedBy",
    }),
    acceptedBy: one(user, {
      fields: [condominiumInvitations.acceptedByUserId],
      references: [user.id],
      relationName: "invitationAcceptedBy",
    }),
    revokedBy: one(user, {
      fields: [condominiumInvitations.revokedByUserId],
      references: [user.id],
      relationName: "invitationRevokedBy",
    }),
    events: many(condominiumInvitationEvents),
  })
)

export const condominiumInvitationEventRelations = relations(
  condominiumInvitationEvents,
  ({ one }) => ({
    invitation: one(condominiumInvitations, {
      fields: [condominiumInvitationEvents.invitationId],
      references: [condominiumInvitations.id],
    }),
    actor: one(user, {
      fields: [condominiumInvitationEvents.actorUserId],
      references: [user.id],
    }),
  })
)
