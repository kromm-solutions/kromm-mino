import { relations } from "drizzle-orm"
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

export const membershipRole = pgEnum("membership_role", [
  "owner",
  "manager",
  "resident",
])

export const condominiums = pgTable("condominium", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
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
  },
  (table) => [
    uniqueIndex("condominium_membership_unique_idx").on(
      table.condominiumId,
      table.userId
    ),
    index("condominium_membership_user_idx").on(table.userId),
  ]
)

export const condominiumRelations = relations(condominiums, ({ many }) => ({
  memberships: many(condominiumMemberships),
}))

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
