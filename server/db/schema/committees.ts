import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiumMemberships, condominiums } from "./condominiums"
import { unitMemberships } from "./units"

export const committeeStatus = pgEnum("committee_status", [
  "active",
  "archived",
])

export const committees = pgTable(
  "committee",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    administrativeReports: boolean("administrative_reports")
      .notNull()
      .default(false),
    financialReports: boolean("financial_reports").notNull().default(false),
    status: committeeStatus("status").notNull().default("active"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    index("committee_condominium_status_idx").on(
      table.condominiumId,
      table.status
    ),
    index("committee_condominium_name_idx").on(table.condominiumId, table.name),
  ]
)

export const committeeMemberships = pgTable(
  "committee_membership",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    committeeId: uuid("committee_id")
      .notNull()
      .references(() => committees.id, { onDelete: "cascade" }),
    unitMembershipId: uuid("unit_membership_id")
      .notNull()
      .references(() => unitMemberships.id, { onDelete: "restrict" }),
    validFrom: timestamp("valid_from", { withTimezone: true })
      .defaultNow()
      .notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    grantedByUserId: text("granted_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedByUserId: text("revoked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("committee_membership_committee_validity_idx").on(
      table.condominiumId,
      table.committeeId,
      table.validFrom,
      table.validUntil
    ),
    index("committee_membership_unit_membership_idx").on(
      table.condominiumId,
      table.unitMembershipId
    ),
    index("committee_membership_granted_by_idx").on(table.grantedByUserId),
  ]
)

export const committeeRelations = relations(committees, ({ many, one }) => ({
  condominium: one(condominiums, {
    fields: [committees.condominiumId],
    references: [condominiums.id],
  }),
  createdBy: one(user, {
    fields: [committees.createdByUserId],
    references: [user.id],
  }),
  memberships: many(committeeMemberships),
}))

export const committeeMembershipRelations = relations(
  committeeMemberships,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [committeeMemberships.condominiumId],
      references: [condominiums.id],
    }),
    committee: one(committees, {
      fields: [committeeMemberships.committeeId],
      references: [committees.id],
    }),
    unitMembership: one(unitMemberships, {
      fields: [committeeMemberships.unitMembershipId],
      references: [unitMemberships.id],
    }),
    grantedBy: one(user, {
      fields: [committeeMemberships.grantedByUserId],
      references: [user.id],
      relationName: "committeeMembershipsGrantedBy",
    }),
    revokedBy: one(user, {
      fields: [committeeMemberships.revokedByUserId],
      references: [user.id],
      relationName: "committeeMembershipsRevokedBy",
    }),
  })
)
