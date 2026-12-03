import { relations } from "drizzle-orm"
import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiums } from "./condominiums"
import { condominiumUnits } from "./units"

export const requestCategory = pgEnum("request_category", [
  "maintenance",
  "security",
  "cleaning",
  "common_area",
  "other",
])

export const requestStatus = pgEnum("request_status", [
  "new",
  "in_progress",
  "resolved",
  "closed",
])

export const requests = pgTable(
  "request",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id").references(() => condominiumUnits.id, {
      onDelete: "set null",
    }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    category: requestCategory("category").notNull(),
    status: requestStatus("status").notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("request_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("request_creator_idx").on(table.createdByUserId),
  ]
)

export const requestRelations = relations(requests, ({ one }) => ({
  condominium: one(condominiums, {
    fields: [requests.condominiumId],
    references: [condominiums.id],
  }),
  unit: one(condominiumUnits, {
    fields: [requests.unitId],
    references: [condominiumUnits.id],
  }),
  createdBy: one(user, {
    fields: [requests.createdByUserId],
    references: [user.id],
  }),
}))
