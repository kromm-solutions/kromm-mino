import { relations, sql } from "drizzle-orm"
import {
  bigint,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { plans } from "./plans"

export const membershipRole = pgEnum("membership_role", [
  "owner",
  "manager",
  "finance",
  "security",
  "resident",
])

export const condominiums = pgTable("condominium", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  planId: uuid("plan_id").references(() => plans.id, { onDelete: "set null" }),
  seatLimitOverride: integer("seat_limit_override"),
  storageLimitOverrideBytes: bigint("storage_limit_override_bytes", {
    mode: "number",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const condominiumMemberships = pgTable(
  "condominium_membership",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: membershipRole("role").notNull().default("resident"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedByUserId: text("revoked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    uniqueIndex("condominium_membership_active_unique_idx")
      .on(table.condominiumId, table.userId)
      .where(sql`${table.revokedAt} IS NULL`),
    index("condominium_membership_user_idx").on(table.userId),
  ]
)

export const condominiumRelations = relations(
  condominiums,
  ({ one, many }) => ({
    plan: one(plans, {
      fields: [condominiums.planId],
      references: [plans.id],
    }),
    memberships: many(condominiumMemberships),
  })
)

export const condominiumMembershipRelations = relations(
  condominiumMemberships,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [condominiumMemberships.condominiumId],
      references: [condominiums.id],
    }),
    user: one(user, {
      fields: [condominiumMemberships.userId],
      references: [user.id],
    }),
  })
)
