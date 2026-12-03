import { relations } from "drizzle-orm"
import {
  boolean,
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
import { condominiumMemberships, condominiums } from "./condominiums"
import { condominiumUnits } from "./units"

export const caseGroup = pgEnum("case_group", [
  "administration",
  "finance",
  "security",
  "all",
])

export const caseCategoryStatus = pgEnum("case_category_status", [
  "active",
  "archived",
])

export const requestStatus = pgEnum("request_status", [
  "new",
  "in_progress",
  "resolved",
  "closed",
])

export const requestCategories = pgTable(
  "request_category",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    group: caseGroup("group").notNull(),
    isInternal: boolean("is_internal").notNull().default(false),
    status: caseCategoryStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("request_category_name_unique_idx").on(
      table.condominiumId,
      table.name
    ),
    index("request_category_group_idx").on(table.condominiumId, table.group),
  ]
)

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
    assigneeMembershipId: uuid("assignee_membership_id").references(
      () => condominiumMemberships.id,
      { onDelete: "set null" }
    ),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => requestCategories.id, { onDelete: "restrict" }),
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
    index("request_assignee_idx").on(table.assigneeMembershipId),
    index("request_category_idx").on(table.categoryId),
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
  category: one(requestCategories, {
    fields: [requests.categoryId],
    references: [requestCategories.id],
  }),
  createdBy: one(user, {
    fields: [requests.createdByUserId],
    references: [user.id],
  }),
  assigneeMembership: one(condominiumMemberships, {
    fields: [requests.assigneeMembershipId],
    references: [condominiumMemberships.id],
  }),
}))

export const requestActivityType = pgEnum("request_activity_type", [
  "created",
  "status_changed",
  "assignee_changed",
  "commented",
])

export const requestActivities = pgTable(
  "request_activity",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    requestId: uuid("request_id")
      .notNull()
      .references(() => requests.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    type: requestActivityType("type").notNull(),
    isInternal: boolean("is_internal").notNull().default(false),
    fromStatus: requestStatus("from_status"),
    toStatus: requestStatus("to_status"),
    fromAssigneeMembershipId: uuid("from_assignee_membership_id").references(
      () => condominiumMemberships.id,
      { onDelete: "set null" }
    ),
    toAssigneeMembershipId: uuid("to_assignee_membership_id").references(
      () => condominiumMemberships.id,
      { onDelete: "set null" }
    ),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("request_activity_request_created_idx").on(
      table.requestId,
      table.createdAt
    ),
    index("request_activity_condominium_idx").on(table.condominiumId),
  ]
)
