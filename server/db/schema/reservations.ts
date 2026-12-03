import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { condominiumUnits } from "./units"
import { condominiums } from "./condominiums"
import { user } from "./auth"

export const reservationStatus = pgEnum("reservation_status", [
  "pending",
  "approved",
  "rejected",
  "expired",
  "cancelled",
  "completed",
])

export const reservationBlockMode = pgEnum("reservation_block_mode", [
  "hourly",
  "predefined",
])

export const spaceDayMode = pgEnum("space_day_mode", [
  "closed",
  "free_use",
  "available",
])

export const reservableSpaces = pgTable(
  "reservable_space",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(false),
    currentPolicyVersion: integer("current_policy_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reservable_space_name_condominium_unique_idx").on(
      table.condominiumId,
      table.name
    ),
    index("reservable_space_condominium_idx").on(table.condominiumId),
  ]
)

export const reservableSpacePolicies = pgTable(
  "reservable_space_policy",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => reservableSpaces.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    timezone: varchar("timezone", { length: 80 }).notNull(),
    blockMode: reservationBlockMode("block_mode").notNull(),
    minDurationMinutes: integer("min_duration_minutes").notNull(),
    maxDurationMinutes: integer("max_duration_minutes").notNull(),
    maxPeople: integer("max_people").notNull(),
    physicalCapacity: integer("physical_capacity").notNull(),
    maxConcurrentPeople: integer("max_concurrent_people").notNull(),
    maxReservationsPerBranchPerDay: integer(
      "max_reservations_per_branch_per_day"
    ).notNull(),
    maxReservationsPerBranchPerWeek: integer(
      "max_reservations_per_branch_per_week"
    ).notNull(),
    maxReservationsPerYear: integer("max_reservations_per_year").notNull(),
    minMinutesBetweenStarts: integer("min_minutes_between_starts").notNull(),
    maxReservationsPerSlot: integer("max_reservations_per_slot").notNull(),
    requiresApproval: boolean("requires_approval").notNull(),
    allowHolidayBookings: boolean("allow_holiday_bookings")
      .notNull()
      .default(false),
    terms: text("terms").notNull(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reservable_space_policy_version_unique_idx").on(
      table.spaceId,
      table.version
    ),
    index("reservable_space_policy_space_idx").on(table.spaceId),
  ]
)

export const reservableSpaceSchedules = pgTable(
  "reservable_space_schedule",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    policyId: uuid("policy_id")
      .notNull()
      .references(() => reservableSpacePolicies.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    mode: spaceDayMode("mode").notNull(),
    opensAt: time("opens_at"),
    closesAt: time("closes_at"),
  },
  (table) => [
    uniqueIndex("reservable_space_schedule_day_unique_idx").on(
      table.policyId,
      table.dayOfWeek
    ),
    index("reservable_space_schedule_policy_idx").on(table.policyId),
  ]
)

export const reservableSpaceBlocks = pgTable(
  "reservable_space_block",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scheduleId: uuid("schedule_id")
      .notNull()
      .references(() => reservableSpaceSchedules.id, { onDelete: "cascade" }),
    opensAt: time("opens_at").notNull(),
    closesAt: time("closes_at").notNull(),
  },
  (table) => [
    uniqueIndex("reservable_space_block_start_unique_idx").on(
      table.scheduleId,
      table.opensAt
    ),
    index("reservable_space_block_schedule_idx").on(table.scheduleId),
  ]
)

export const condominiumHolidays = pgTable(
  "condominium_holiday",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    blocksReservations: boolean("blocks_reservations").notNull().default(true),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("condominium_holiday_day_unique_idx").on(
      table.condominiumId,
      table.day
    ),
    index("condominium_holiday_condominium_idx").on(table.condominiumId),
  ]
)

export const reservations = pgTable(
  "reservation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => reservableSpaces.id, { onDelete: "restrict" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => condominiumUnits.id, { onDelete: "restrict" }),
    policyId: uuid("policy_id")
      .notNull()
      .references(() => reservableSpacePolicies.id, { onDelete: "restrict" }),
    policyVersion: integer("policy_version").notNull(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    attendeeCount: integer("attendee_count").notNull(),
    note: text("note"),
    acceptedTerms: text("accepted_terms").notNull(),
    termsAcceptedAt: timestamp("terms_accepted_at", {
      withTimezone: true,
    }).notNull(),
    status: reservationStatus("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("reservation_space_time_idx").on(
      table.spaceId,
      table.startAt,
      table.endAt
    ),
    index("reservation_branch_time_idx").on(
      table.unitId,
      table.startAt,
      table.status
    ),
    index("reservation_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("reservation_creator_idx").on(table.createdByUserId),
  ]
)
