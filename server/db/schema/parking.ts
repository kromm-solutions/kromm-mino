import { relations } from "drizzle-orm"
import {
  index,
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
import { condominiumUnits } from "./units"

export const parkingSpaceStatus = pgEnum("parking_space_status", [
  "operational",
  "out_of_service",
])

export const parkingAuditAction = pgEnum("parking_audit_action", [
  "building_created",
  "space_created",
  "space_status_changed",
  "assignment_created",
  "assignment_ended",
])

export const parkingBuildings = pgTable(
  "parking_building",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("parking_building_name_unique_idx").on(
      table.condominiumId,
      table.name
    ),
    index("parking_building_condominium_idx").on(table.condominiumId),
  ]
)

export const parkingSpaces = pgTable(
  "parking_space",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id")
      .notNull()
      .references(() => parkingBuildings.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 40 }).notNull(),
    status: parkingSpaceStatus("status").notNull().default("operational"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("parking_space_building_code_unique_idx").on(
      table.buildingId,
      table.code
    ),
    index("parking_space_condominium_idx").on(table.condominiumId),
    index("parking_space_building_idx").on(table.buildingId),
  ]
)

export const parkingAssignments = pgTable(
  "parking_assignment",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    parkingSpaceId: uuid("parking_space_id")
      .notNull()
      .references(() => parkingSpaces.id, { onDelete: "restrict" }),
    filialId: uuid("filial_id")
      .notNull()
      .references(() => condominiumUnits.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    assignedByUserId: text("assigned_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    endedByUserId: text("ended_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("parking_assignment_space_period_idx").on(
      table.parkingSpaceId,
      table.startsAt,
      table.endsAt
    ),
    index("parking_assignment_condominium_idx").on(table.condominiumId),
    index("parking_assignment_filial_idx").on(table.filialId),
  ]
)

export const parkingAuditEvents = pgTable(
  "parking_audit_event",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    parkingSpaceId: uuid("parking_space_id").references(
      () => parkingSpaces.id,
      { onDelete: "set null" }
    ),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    action: parkingAuditAction("action").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("parking_audit_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("parking_audit_space_idx").on(table.parkingSpaceId),
  ]
)

export const parkingBuildingRelations = relations(
  parkingBuildings,
  ({ many }) => ({ spaces: many(parkingSpaces) })
)

export const parkingSpaceRelations = relations(
  parkingSpaces,
  ({ one, many }) => ({
    building: one(parkingBuildings, {
      fields: [parkingSpaces.buildingId],
      references: [parkingBuildings.id],
    }),
    assignments: many(parkingAssignments),
  })
)

export const parkingAssignmentRelations = relations(
  parkingAssignments,
  ({ one }) => ({
    space: one(parkingSpaces, {
      fields: [parkingAssignments.parkingSpaceId],
      references: [parkingSpaces.id],
    }),
    filial: one(condominiumUnits, {
      fields: [parkingAssignments.filialId],
      references: [condominiumUnits.id],
    }),
    assignedBy: one(user, {
      fields: [parkingAssignments.assignedByUserId],
      references: [user.id],
      relationName: "parkingAssignmentsAssignedBy",
    }),
    endedBy: one(user, {
      fields: [parkingAssignments.endedByUserId],
      references: [user.id],
      relationName: "parkingAssignmentsEndedBy",
    }),
  })
)

export const parkingAuditEventRelations = relations(
  parkingAuditEvents,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [parkingAuditEvents.condominiumId],
      references: [condominiums.id],
    }),
    space: one(parkingSpaces, {
      fields: [parkingAuditEvents.parkingSpaceId],
      references: [parkingSpaces.id],
    }),
    actor: one(user, {
      fields: [parkingAuditEvents.actorUserId],
      references: [user.id],
    }),
  })
)
