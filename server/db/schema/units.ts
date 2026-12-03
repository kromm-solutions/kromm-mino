import { relations } from "drizzle-orm"
import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  text,
  varchar,
} from "drizzle-orm/pg-core"
import { condominiumMemberships, condominiums } from "./condominiums"
import { user } from "./auth"

export const unitMemberRole = pgEnum("unit_member_role", [
  "owner",
  "resident",
  "tenant",
])

export const condominiumUnitStatus = pgEnum("condominium_unit_status", [
  "active",
  "inactive",
])

export const condominiumUnits = pgTable(
  "condominium_unit",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    building: varchar("building", { length: 80 })
      .notNull()
      .default("Principal"),
    number: varchar("number", { length: 40 }).notNull(),
    code: varchar("code", { length: 120 }).notNull(),
    area: numeric("area", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    coefficient: numeric("coefficient", { precision: 13, scale: 10 })
      .notNull()
      .default("0"),
    status: condominiumUnitStatus("status").notNull().default("active"),
    floor: integer("floor"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("condominium_unit_location_unique_idx").on(
      table.condominiumId,
      table.building,
      table.number
    ),
    uniqueIndex("condominium_unit_code_unique_idx").on(
      table.condominiumId,
      table.code
    ),
    index("condominium_unit_condominium_idx").on(table.condominiumId),
  ]
)

export const unitMemberships = pgTable(
  "unit_membership",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => condominiumUnits.id, { onDelete: "cascade" }),
    condominiumMembershipId: uuid("condominium_membership_id")
      .notNull()
      .references(() => condominiumMemberships.id, { onDelete: "cascade" }),
    role: unitMemberRole("role").notNull().default("resident"),
    validFrom: timestamp("valid_from", { withTimezone: true })
      .defaultNow()
      .notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedByUserId: text("revoked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("unit_membership_unit_condominium_membership_idx").on(
      table.unitId,
      table.condominiumMembershipId
    ),
    index("unit_membership_condominium_membership_idx").on(
      table.condominiumMembershipId
    ),
  ]
)

export const unitRelations = relations(condominiumUnits, ({ one, many }) => ({
  condominium: one(condominiums, {
    fields: [condominiumUnits.condominiumId],
    references: [condominiums.id],
  }),
  memberships: many(unitMemberships),
}))

export const unitMembershipRelations = relations(
  unitMemberships,
  ({ one }) => ({
    unit: one(condominiumUnits, {
      fields: [unitMemberships.unitId],
      references: [condominiumUnits.id],
    }),
    condominiumMembership: one(condominiumMemberships, {
      fields: [unitMemberships.condominiumMembershipId],
      references: [condominiumMemberships.id],
    }),
  })
)
