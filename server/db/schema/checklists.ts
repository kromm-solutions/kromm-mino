import { relations, sql } from "drizzle-orm"
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiums } from "./condominiums"

export const checklistVersionStatus = pgEnum("checklist_version_status", [
  "draft",
  "active",
  "retired",
])

export const checklistRunStatus = pgEnum("checklist_run_status", [
  "in_progress",
  "completed",
])

export const checklistTaskResult = pgEnum("checklist_task_result", [
  "unmarked",
  "complete",
  "incident",
])

export const checklists = pgTable(
  "checklist",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    nextVersion: integer("next_version").notNull().default(1),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("checklist_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
  ]
)

export const checklistVersions = pgTable(
  "checklist_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    checklistId: uuid("checklist_id")
      .notNull()
      .references(() => checklists.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    status: checklistVersionStatus("status").notNull().default("draft"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    activatedByUserId: text("activated_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("checklist_version_number_unique").on(
      table.checklistId,
      table.version
    ),
    uniqueIndex("checklist_one_active_version_unique")
      .on(table.checklistId)
      .where(sql`${table.status} = 'active'`),
    index("checklist_version_status_idx").on(table.checklistId, table.status),
  ]
)

export const checklistVersionTasks = pgTable(
  "checklist_version_task",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => checklistVersions.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    instructions: text("instructions"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("checklist_version_task_position_unique").on(
      table.versionId,
      table.position
    ),
    index("checklist_version_task_version_idx").on(table.versionId),
  ]
)

export const checklistRuns = pgTable(
  "checklist_run",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    checklistId: uuid("checklist_id")
      .notNull()
      .references(() => checklists.id, { onDelete: "restrict" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => checklistVersions.id, { onDelete: "restrict" }),
    startedByUserId: text("started_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    status: checklistRunStatus("status").notNull().default("in_progress"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("checklist_run_condominium_started_idx").on(
      table.condominiumId,
      table.startedAt
    ),
    index("checklist_run_checklist_version_idx").on(
      table.checklistId,
      table.versionId
    ),
  ]
)

export const checklistRunTasks = pgTable(
  "checklist_run_task",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => checklistRuns.id, { onDelete: "cascade" }),
    versionTaskId: uuid("version_task_id")
      .notNull()
      .references(() => checklistVersionTasks.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    instructions: text("instructions"),
    result: checklistTaskResult("result").notNull().default("unmarked"),
    incidentReason: text("incident_reason"),
    markedByUserId: text("marked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    markedAt: timestamp("marked_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("checklist_run_task_unique").on(
      table.runId,
      table.versionTaskId
    ),
    index("checklist_run_task_run_position_idx").on(
      table.runId,
      table.position
    ),
  ]
)

export const checklistAuditEvents = pgTable(
  "checklist_audit_event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    entityType: varchar("entity_type", { length: 32 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    action: varchar("action", { length: 48 }).notNull(),
    details: jsonb("details")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("checklist_audit_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("checklist_audit_entity_idx").on(table.entityType, table.entityId),
  ]
)

export const checklistRelations = relations(checklists, ({ many }) => ({
  versions: many(checklistVersions),
  runs: many(checklistRuns),
}))

export const checklistVersionRelations = relations(
  checklistVersions,
  ({ one, many }) => ({
    checklist: one(checklists, {
      fields: [checklistVersions.checklistId],
      references: [checklists.id],
    }),
    tasks: many(checklistVersionTasks),
    runs: many(checklistRuns),
  })
)

export const checklistVersionTaskRelations = relations(
  checklistVersionTasks,
  ({ one, many }) => ({
    version: one(checklistVersions, {
      fields: [checklistVersionTasks.versionId],
      references: [checklistVersions.id],
    }),
    runTasks: many(checklistRunTasks),
  })
)

export const checklistRunRelations = relations(
  checklistRuns,
  ({ one, many }) => ({
    checklist: one(checklists, {
      fields: [checklistRuns.checklistId],
      references: [checklists.id],
    }),
    version: one(checklistVersions, {
      fields: [checklistRuns.versionId],
      references: [checklistVersions.id],
    }),
    tasks: many(checklistRunTasks),
  })
)

export const checklistRunTaskRelations = relations(
  checklistRunTasks,
  ({ one }) => ({
    run: one(checklistRuns, {
      fields: [checklistRunTasks.runId],
      references: [checklistRuns.id],
    }),
    versionTask: one(checklistVersionTasks, {
      fields: [checklistRunTasks.versionTaskId],
      references: [checklistVersionTasks.id],
    }),
  })
)
