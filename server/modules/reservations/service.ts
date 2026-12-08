import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  gt,
  inArray,
  isNull,
  lte,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import {
  condominiumHolidays,
  reservableSpaceBlocks,
  reservableSpacePolicies,
  reservableSpaces,
  reservableSpaceSchedules,
  reservations,
} from "@server/db/schema/reservations"
import { condominiumUnits, unitMemberships } from "@server/db/schema/units"
import type {
  AvailabilityQuery,
  CreateHolidayInput,
  CreateReservationInput,
  CreateSpaceInput,
  ReplaceScheduleInput,
  UpdateReservationInput,
  UpdateSpaceInput,
} from "./validation"
import {
  getDayRange,
  getLocalDateTime,
  getWeekRangeMonday,
  getYearRange,
  minutesBetween,
} from "./time"

const blockingStatuses = ["pending", "approved"] as const
const countingStatuses = ["pending", "approved", "completed"] as const

function canManage(role: string) {
  return role === "owner" || role === "manager"
}

function canUse(role: string) {
  return canManage(role) || role === "resident"
}

function policyValues(
  spaceId: string,
  version: number,
  createdByUserId: string,
  policy: CreateSpaceInput["policy"]
) {
  return { spaceId, version, createdByUserId, ...policy }
}

export async function listSpaces(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canUse(membership.role)) return { kind: "forbidden" as const }

  const conditions = [eq(reservableSpaces.condominiumId, condominiumId)]
  if (membership.role === "resident") {
    conditions.push(eq(reservableSpaces.isActive, true))
  }

  const spaces = await getDatabase()
    .select({ space: reservableSpaces, policy: reservableSpacePolicies })
    .from(reservableSpaces)
    .leftJoin(
      reservableSpacePolicies,
      and(
        eq(reservableSpacePolicies.spaceId, reservableSpaces.id),
        eq(
          reservableSpacePolicies.version,
          reservableSpaces.currentPolicyVersion
        )
      )
    )
    .where(and(...conditions))
    .orderBy(reservableSpaces.name)

  const data = spaces.map(({ space, policy }) => ({
    ...space,
    policy: policy ?? undefined,
  }))

  return { kind: "ok" as const, spaces: data }
}

export async function createSpace(
  condominiumId: string,
  userId: string,
  input: CreateSpaceInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    const activeMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!activeMembership || activeMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(activeMembership.role)) return { kind: "forbidden" as const }

    const space = await transaction
      .insert(reservableSpaces)
      .values({
        condominiumId,
        createdByUserId: userId,
        name: input.name,
        description: input.description ?? null,
        isActive: false,
        currentPolicyVersion: 1,
      })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))
    if (!space) return { kind: "duplicate" as const }

    const [policy] = await transaction
      .insert(reservableSpacePolicies)
      .values(policyValues(space.id, 1, userId, input.policy))
      .returning()

    return { kind: "ok" as const, space, policy }
  })
}

export async function updateSpace(
  condominiumId: string,
  spaceId: string,
  userId: string,
  input: UpdateSpaceInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${spaceId}, 0))`
    )

    const space = await transaction
      .select()
      .from(reservableSpaces)
      .where(
        and(
          eq(reservableSpaces.id, spaceId),
          eq(reservableSpaces.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!space) return { kind: "not-found" as const }
    const refreshedMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!refreshedMembership || refreshedMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(refreshedMembership.role)) {
      return { kind: "forbidden" as const }
    }

    let policyVersion = space.currentPolicyVersion
    let policyChanged = false
    if (input.policy) {
      const [currentPolicy] = await transaction
        .select()
        .from(reservableSpacePolicies)
        .where(
          and(
            eq(reservableSpacePolicies.spaceId, space.id),
            eq(reservableSpacePolicies.version, space.currentPolicyVersion)
          )
        )
        .limit(1)
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!currentPolicy) return { kind: "policy-not-found" as const }

      const nextPolicy = {
        timezone: input.policy.timezone ?? currentPolicy.timezone,
        blockMode: input.policy.blockMode ?? currentPolicy.blockMode,
        minDurationMinutes:
          input.policy.minDurationMinutes ?? currentPolicy.minDurationMinutes,
        maxDurationMinutes:
          input.policy.maxDurationMinutes ?? currentPolicy.maxDurationMinutes,
        maxPeople: input.policy.maxPeople ?? currentPolicy.maxPeople,
        physicalCapacity:
          input.policy.physicalCapacity ?? currentPolicy.physicalCapacity,
        maxConcurrentPeople:
          input.policy.maxConcurrentPeople ?? currentPolicy.maxConcurrentPeople,
        maxReservationsPerBranchPerDay:
          input.policy.maxReservationsPerBranchPerDay ??
          currentPolicy.maxReservationsPerBranchPerDay,
        maxReservationsPerBranchPerWeek:
          input.policy.maxReservationsPerBranchPerWeek ??
          currentPolicy.maxReservationsPerBranchPerWeek,
        maxReservationsPerYear:
          input.policy.maxReservationsPerYear ??
          currentPolicy.maxReservationsPerYear,
        minMinutesBetweenStarts:
          input.policy.minMinutesBetweenStarts ??
          currentPolicy.minMinutesBetweenStarts,
        maxReservationsPerSlot:
          input.policy.maxReservationsPerSlot ??
          currentPolicy.maxReservationsPerSlot,
        requiresApproval:
          input.policy.requiresApproval ?? currentPolicy.requiresApproval,
        allowHolidayBookings:
          input.policy.allowHolidayBookings ??
          currentPolicy.allowHolidayBookings,
        terms: input.policy.terms ?? currentPolicy.terms,
      }
      if (nextPolicy.minDurationMinutes > nextPolicy.maxDurationMinutes) {
        return { kind: "invalid-policy" as const }
      }

      policyVersion += 1
      await transaction.insert(reservableSpacePolicies).values({
        spaceId: space.id,
        version: policyVersion,
        createdByUserId: userId,
        ...nextPolicy,
      })
      policyChanged = true
    }

    const nextActive = policyChanged
      ? false
      : (input.isActive ?? space.isActive)
    if (nextActive) {
      const [policy] = await transaction
        .select()
        .from(reservableSpacePolicies)
        .where(
          and(
            eq(reservableSpacePolicies.spaceId, space.id),
            eq(reservableSpacePolicies.version, policyVersion)
          )
        )
        .limit(1)
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!policy) return { kind: "policy-not-found" as const }

      const days = await transaction
        .select()
        .from(reservableSpaceSchedules)
        .where(eq(reservableSpaceSchedules.policyId, policy.id))
      if (
        days.length !== 7 ||
        new Set(days.map((day) => day.dayOfWeek)).size !== 7 ||
        days.some(
          (day) =>
            day.mode !== "closed" &&
            (!day.opensAt || !day.closesAt || day.opensAt >= day.closesAt)
        )
      ) {
        return { kind: "schedule-required" as const }
      }
      if (policy.blockMode === "predefined") {
        for (const day of days) {
          if (day.mode !== "available") continue
          const [block] = await transaction
            .select({ id: reservableSpaceBlocks.id })
            .from(reservableSpaceBlocks)
            .where(eq(reservableSpaceBlocks.scheduleId, day.id))
            .limit(1)
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          if (!block) return { kind: "schedule-required" as const }
        }
      } else if (
        days.some(
          (day) =>
            day.mode === "available" &&
            minutesBetween(day.opensAt!, day.closesAt!) % 60 !== 0
        )
      ) {
        return { kind: "schedule-required" as const }
      }
    }

    const [updated] = await transaction
      .update(reservableSpaces)
      .set({
        name: input.name ?? space.name,
        description:
          input.description === undefined
            ? space.description
            : input.description,
        isActive: nextActive,
        currentPolicyVersion: policyVersion,
        updatedAt: new Date(),
      })
      .where(eq(reservableSpaces.id, space.id))
      .returning()

    return { kind: "ok" as const, space: updated, policyChanged }
  })
}

export async function replaceSchedule(
  condominiumId: string,
  spaceId: string,
  userId: string,
  input: ReplaceScheduleInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${spaceId}, 0))`
    )
    const [space] = await transaction
      .select()
      .from(reservableSpaces)
      .where(
        and(
          eq(reservableSpaces.id, spaceId),
          eq(reservableSpaces.condominiumId, condominiumId)
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!space) return { kind: "not-found" as const }

    const refreshedMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!refreshedMembership || refreshedMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(refreshedMembership.role)) {
      return { kind: "forbidden" as const }
    }

    const [currentPolicy] = await transaction
      .select()
      .from(reservableSpacePolicies)
      .where(
        and(
          eq(reservableSpacePolicies.spaceId, space.id),
          eq(reservableSpacePolicies.version, space.currentPolicyVersion)
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!currentPolicy) return { kind: "policy-not-found" as const }

    if (!scheduleMatchesPolicy(input, currentPolicy.blockMode)) {
      return { kind: "invalid-block-layout" as const }
    }

    const nextVersion = currentPolicy.version + 1
    const [nextPolicy] = await transaction
      .insert(reservableSpacePolicies)
      .values({
        spaceId: space.id,
        version: nextVersion,
        timezone: currentPolicy.timezone,
        blockMode: currentPolicy.blockMode,
        minDurationMinutes: currentPolicy.minDurationMinutes,
        maxDurationMinutes: currentPolicy.maxDurationMinutes,
        maxPeople: currentPolicy.maxPeople,
        physicalCapacity: currentPolicy.physicalCapacity,
        maxConcurrentPeople: currentPolicy.maxConcurrentPeople,
        maxReservationsPerBranchPerDay:
          currentPolicy.maxReservationsPerBranchPerDay,
        maxReservationsPerBranchPerWeek:
          currentPolicy.maxReservationsPerBranchPerWeek,
        maxReservationsPerYear: currentPolicy.maxReservationsPerYear,
        minMinutesBetweenStarts: currentPolicy.minMinutesBetweenStarts,
        maxReservationsPerSlot: currentPolicy.maxReservationsPerSlot,
        requiresApproval: currentPolicy.requiresApproval,
        allowHolidayBookings: currentPolicy.allowHolidayBookings,
        terms: currentPolicy.terms,
        createdByUserId: userId,
      })
      .returning()

    for (const day of input.days) {
      const [schedule] = await transaction
        .insert(reservableSpaceSchedules)
        .values({
          policyId: nextPolicy.id,
          dayOfWeek: day.dayOfWeek,
          mode: day.mode,
          opensAt: day.mode === "closed" ? null : (day.opensAt ?? null),
          closesAt: day.mode === "closed" ? null : (day.closesAt ?? null),
        })
        .returning()

      if (
        currentPolicy.blockMode === "predefined" &&
        day.mode === "available"
      ) {
        const blocks = day.blocks ?? []
        if (blocks.length > 0) {
          await transaction.insert(reservableSpaceBlocks).values(
            blocks.map((block) => ({
              scheduleId: schedule.id,
              opensAt: block.opensAt,
              closesAt: block.closesAt,
            }))
          )
        }
      }
    }

    const [updated] = await transaction
      .update(reservableSpaces)
      .set({ currentPolicyVersion: nextVersion, updatedAt: new Date() })
      .where(eq(reservableSpaces.id, space.id))
      .returning()

    return { kind: "ok" as const, space: updated, policy: nextPolicy }
  })
}

export async function listHolidays(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null
  if (!canUse(membership.role)) return { kind: "forbidden" as const }

  const holidays = await getDatabase()
    .select()
    .from(condominiumHolidays)
    .where(eq(condominiumHolidays.condominiumId, condominiumId))
    .orderBy(condominiumHolidays.day)

  return { kind: "ok" as const, holidays }
}

export async function createHoliday(
  condominiumId: string,
  userId: string,
  input: CreateHolidayInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }
  const confirmedMembership = await getCondominiumMembership(
    condominiumId,
    userId
  )
  if (!confirmedMembership || confirmedMembership.id !== membership.id) {
    return { kind: "not-found" as const }
  }
  if (!canManage(confirmedMembership.role)) {
    return { kind: "forbidden" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"holiday:" + condominiumId + ":" + input.day}, 0))`
    )
    const activeMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!activeMembership || activeMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(activeMembership.role)) return { kind: "forbidden" as const }

    const holiday = await transaction
      .insert(condominiumHolidays)
      .values({
        condominiumId,
        createdByUserId: userId,
        day: input.day,
        name: input.name,
        blocksReservations: true,
      })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))
    if (!holiday) return { kind: "duplicate" as const }
    return { kind: "ok" as const, holiday }
  })
}

export async function removeHoliday(
  condominiumId: string,
  holidayId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }
  const confirmedMembership = await getCondominiumMembership(
    condominiumId,
    userId
  )
  if (!confirmedMembership || confirmedMembership.id !== membership.id) {
    return { kind: "not-found" as const }
  }
  if (!canManage(confirmedMembership.role)) {
    return { kind: "forbidden" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    const existing = await transaction
      .select({ day: condominiumHolidays.day })
      .from(condominiumHolidays)
      .where(
        and(
          eq(condominiumHolidays.id, holidayId),
          eq(condominiumHolidays.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!existing) return { kind: "not-found" as const }
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"holiday:" + condominiumId + ":" + existing.day}, 0))`
    )
    const activeMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!activeMembership || activeMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(activeMembership.role)) return { kind: "forbidden" as const }

    const [holiday] = await transaction
      .delete(condominiumHolidays)
      .where(
        and(
          eq(condominiumHolidays.id, holidayId),
          eq(condominiumHolidays.condominiumId, condominiumId)
        )
      )
      .returning({ id: condominiumHolidays.id })
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!holiday) return { kind: "not-found" as const }
    return { kind: "ok" as const }
  })
}

export async function getSpaceAvailability(
  condominiumId: string,
  spaceId: string,
  userId: string,
  range: AvailabilityQuery
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canUse(membership.role)) return { kind: "forbidden" as const }

  await advanceReservationStatuses(condominiumId)
  const [space] = await getDatabase()
    .select()
    .from(reservableSpaces)
    .where(
      and(
        eq(reservableSpaces.id, spaceId),
        eq(reservableSpaces.condominiumId, condominiumId),
        ...(membership.role === "resident"
          ? [eq(reservableSpaces.isActive, true)]
          : [])
      )
    )
    .limit(1)
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!space) return { kind: "not-found" as const }

  const [policy] = await getDatabase()
    .select()
    .from(reservableSpacePolicies)
    .where(
      and(
        eq(reservableSpacePolicies.spaceId, space.id),
        eq(reservableSpacePolicies.version, space.currentPolicyVersion)
      )
    )
    .limit(1)
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!policy) return { kind: "policy-not-found" as const }

  const schedule = await readSchedule(policy.id)
  const fromDate = getLocalDateTime(new Date(range.from), policy.timezone).date
  const toDate = getLocalDateTime(new Date(range.to), policy.timezone).date
  const holidays = await getDatabase()
    .select({ day: condominiumHolidays.day, name: condominiumHolidays.name })
    .from(condominiumHolidays)
    .where(
      and(
        eq(condominiumHolidays.condominiumId, condominiumId),
        eq(condominiumHolidays.blocksReservations, true),
        gte(condominiumHolidays.day, fromDate),
        lte(condominiumHolidays.day, toDate)
      )
    )
    .orderBy(condominiumHolidays.day)

  const busyPeriods = await getDatabase()
    .select({
      startAt: reservations.startAt,
      endAt: reservations.endAt,
      status: reservations.status,
    })
    .from(reservations)
    .where(
      and(
        eq(reservations.spaceId, spaceId),
        eq(reservations.condominiumId, condominiumId),
        inArray(reservations.status, blockingStatuses),
        lt(reservations.startAt, new Date(range.to)),
        gt(reservations.endAt, new Date(range.from))
      )
    )
    .orderBy(reservations.startAt)

  return {
    kind: "ok" as const,
    space,
    policy,
    schedule,
    holidays,
    busyPeriods,
  }
}

export async function listReservations(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canUse(membership.role)) return { kind: "forbidden" as const }

  await advanceReservationStatuses(condominiumId)
  const conditions = [eq(reservations.condominiumId, condominiumId)]
  if (membership.role === "resident") {
    conditions.push(eq(reservations.createdByUserId, userId))
  }

  const items = await getDatabase()
    .select({
      reservation: reservations,
      spaceName: reservableSpaces.name,
      unitNumber: condominiumUnits.number,
    })
    .from(reservations)
    .innerJoin(reservableSpaces, eq(reservations.spaceId, reservableSpaces.id))
    .innerJoin(condominiumUnits, eq(reservations.unitId, condominiumUnits.id))
    .where(and(...conditions))
    .orderBy(desc(reservations.startAt))

  return { kind: "ok" as const, reservations: items }
}

export async function createReservation(
  condominiumId: string,
  userId: string,
  input: CreateReservationInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role !== "resident") return { kind: "forbidden" as const }

  await advanceReservationStatuses(condominiumId)
  const startAt = new Date(input.startAt)
  const endAt = new Date(input.endAt)
  const durationMs = endAt.getTime() - startAt.getTime()
  if (
    durationMs <= 0 ||
    durationMs % 60_000 !== 0 ||
    startAt.getSeconds() !== 0 ||
    startAt.getMilliseconds() !== 0 ||
    endAt.getSeconds() !== 0 ||
    endAt.getMilliseconds() !== 0
  ) {
    return { kind: "invalid-duration" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${input.spaceId}, 0))`
    )

    const activeMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (
      !activeMembership ||
      activeMembership.id !== membership.id ||
      activeMembership.role !== "resident"
    ) {
      return { kind: "not-found" as const }
    }

    const now = new Date()
    const [assignedUnit] = await transaction
      .select({ id: condominiumUnits.id })
      .from(unitMemberships)
      .innerJoin(
        condominiumUnits,
        eq(unitMemberships.unitId, condominiumUnits.id)
      )
      .where(
        and(
          eq(condominiumUnits.id, input.unitId),
          eq(condominiumUnits.condominiumId, condominiumId),
          eq(condominiumUnits.status, "active"),
          eq(unitMemberships.condominiumMembershipId, activeMembership.id),
          isNull(unitMemberships.revokedAt),
          lte(unitMemberships.validFrom, now),
          or(
            isNull(unitMemberships.validUntil),
            gt(unitMemberships.validUntil, now)
          )
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!assignedUnit) return { kind: "unit-not-assigned" as const }

    if (startAt <= new Date()) return { kind: "start-in-past" as const }

    const [space] = await transaction
      .select()
      .from(reservableSpaces)
      .where(
        and(
          eq(reservableSpaces.id, input.spaceId),
          eq(reservableSpaces.condominiumId, condominiumId)
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!space) return { kind: "space-not-found" as const }
    if (!space.isActive) return { kind: "space-inactive" as const }

    const [policy] = await transaction
      .select()
      .from(reservableSpacePolicies)
      .where(
        and(
          eq(reservableSpacePolicies.spaceId, space.id),
          eq(reservableSpacePolicies.version, space.currentPolicyVersion)
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!policy) return { kind: "policy-not-found" as const }
    if (policy.version !== input.acceptedPolicyVersion) {
      return {
        kind: "policy-changed" as const,
        policyVersion: policy.version,
        terms: policy.terms,
      }
    }

    const durationMinutes = durationMs / 60_000
    if (
      durationMinutes < policy.minDurationMinutes ||
      durationMinutes > policy.maxDurationMinutes
    ) {
      return { kind: "duration-out-of-range" as const }
    }
    if (
      input.attendeeCount > policy.maxPeople ||
      input.attendeeCount > policy.physicalCapacity ||
      input.attendeeCount > policy.maxConcurrentPeople
    ) {
      return { kind: "capacity-exceeded" as const }
    }

    const localStart = getLocalDateTime(startAt, policy.timezone)
    const localEnd = getLocalDateTime(endAt, policy.timezone)
    if (localStart.date !== localEnd.date) {
      return { kind: "crosses-day-boundary" as const }
    }

    const [schedule] = await transaction
      .select()
      .from(reservableSpaceSchedules)
      .where(
        and(
          eq(reservableSpaceSchedules.policyId, policy.id),
          eq(reservableSpaceSchedules.dayOfWeek, localStart.dayOfWeek)
        )
      )
      .limit(1)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!schedule || schedule.mode !== "available") {
      return { kind: "schedule-unavailable" as const }
    }
    if (
      !schedule.opensAt ||
      !schedule.closesAt ||
      localStart.time < schedule.opensAt ||
      localEnd.time > schedule.closesAt
    ) {
      return { kind: "outside-hours" as const }
    }

    if (policy.blockMode === "hourly") {
      if (
        durationMinutes % 60 !== 0 ||
        minutesBetween(schedule.opensAt, localStart.time) % 60 !== 0 ||
        minutesBetween(schedule.opensAt, localEnd.time) % 60 !== 0
      ) {
        return { kind: "invalid-time-block" as const }
      }
    } else {
      const block = await transaction
        .select({ id: reservableSpaceBlocks.id })
        .from(reservableSpaceBlocks)
        .where(
          and(
            eq(reservableSpaceBlocks.scheduleId, schedule.id),
            eq(reservableSpaceBlocks.opensAt, localStart.time),
            eq(reservableSpaceBlocks.closesAt, localEnd.time)
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (!block) return { kind: "invalid-time-block" as const }
    }

    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"holiday:" + condominiumId + ":" + localStart.date}, 0))`
    )
    const holiday = await transaction
      .select({ id: condominiumHolidays.id })
      .from(condominiumHolidays)
      .where(
        and(
          eq(condominiumHolidays.condominiumId, condominiumId),
          eq(condominiumHolidays.day, localStart.date),
          eq(condominiumHolidays.blocksReservations, true)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (holiday && !policy.allowHolidayBookings) {
      return { kind: "holiday-blocked" as const }
    }

    const day = getDayRange(localStart.date, policy.timezone)
    const week = getWeekRangeMonday(localStart.date, policy.timezone)
    const year = getYearRange(localStart.date, policy.timezone)
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"unit:" + input.unitId}, 0))`
    )
    const countBranchReservations = async (start: Date, end: Date) => {
      const [result] = await transaction
        .select({ value: count() })
        .from(reservations)
        .where(
          and(
            eq(reservations.condominiumId, condominiumId),
            eq(reservations.unitId, input.unitId),
            inArray(reservations.status, countingStatuses),
            gte(reservations.startAt, start),
            lt(reservations.startAt, end)
          )
        )
      return result.value
    }

    if (
      policy.maxReservationsPerBranchPerDay > 0 &&
      (await countBranchReservations(day.start, day.end)) >=
        policy.maxReservationsPerBranchPerDay
    ) {
      return { kind: "branch-day-limit" as const }
    }
    if (
      policy.maxReservationsPerBranchPerWeek > 0 &&
      (await countBranchReservations(week.start, week.end)) >=
        policy.maxReservationsPerBranchPerWeek
    ) {
      return { kind: "branch-week-limit" as const }
    }
    if (
      policy.maxReservationsPerYear > 0 &&
      (await countBranchReservations(year.start, year.end)) >=
        policy.maxReservationsPerYear
    ) {
      return { kind: "branch-year-limit" as const }
    }

    if (policy.maxReservationsPerSlot > 0) {
      const [slotCount] = await transaction
        .select({ value: count() })
        .from(reservations)
        .where(
          and(
            eq(reservations.condominiumId, condominiumId),
            eq(reservations.spaceId, input.spaceId),
            eq(reservations.startAt, startAt),
            inArray(reservations.status, countingStatuses)
          )
        )
      if (slotCount.value >= policy.maxReservationsPerSlot) {
        return { kind: "slot-limit" as const }
      }
    }

    if (policy.minMinutesBetweenStarts > 0) {
      const startRange = policy.minMinutesBetweenStarts * 60_000
      const nearbyStart = await transaction
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            eq(reservations.condominiumId, condominiumId),
            eq(reservations.spaceId, input.spaceId),
            inArray(reservations.status, blockingStatuses),
            gt(reservations.startAt, new Date(startAt.getTime() - startRange)),
            lt(reservations.startAt, new Date(startAt.getTime() + startRange))
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (nearbyStart) return { kind: "minimum-gap" as const }
    }

    const overlapping = await transaction
      .select({ attendeeCount: reservations.attendeeCount })
      .from(reservations)
      .where(
        and(
          eq(reservations.condominiumId, condominiumId),
          eq(reservations.spaceId, input.spaceId),
          inArray(reservations.status, blockingStatuses),
          lt(reservations.startAt, endAt),
          gt(reservations.endAt, startAt)
        )
      )
    const concurrentPeople = overlapping.reduce(
      (total, reservation) => total + reservation.attendeeCount,
      input.attendeeCount
    )
    if (concurrentPeople > policy.maxConcurrentPeople) {
      return { kind: "concurrent-capacity" as const }
    }
    if (overlapping.length > 0) return { kind: "time-conflict" as const }

    const [reservation] = await transaction
      .insert(reservations)
      .values({
        condominiumId,
        spaceId: input.spaceId,
        unitId: input.unitId,
        policyId: policy.id,
        policyVersion: policy.version,
        createdByUserId: userId,
        startAt,
        endAt,
        attendeeCount: input.attendeeCount,
        note: input.note ?? null,
        acceptedTerms: policy.terms,
        termsAcceptedAt: new Date(),
        status: policy.requiresApproval ? "pending" : "approved",
      })
      .returning()

    return { kind: "ok" as const, reservation }
  })
}

export async function updateReservation(
  condominiumId: string,
  reservationId: string,
  userId: string,
  input: UpdateReservationInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canUse(membership.role)) return { kind: "forbidden" as const }
  if (membership.role === "resident" && input.status !== "cancelled") {
    return { kind: "forbidden" as const }
  }

  await advanceReservationStatuses(condominiumId)

  return getDatabase().transaction(async (transaction) => {
    const initial = await transaction
      .select({
        id: reservations.id,
        spaceId: reservations.spaceId,
        unitId: reservations.unitId,
      })
      .from(reservations)
      .where(
        and(
          eq(reservations.id, reservationId),
          eq(reservations.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!initial) return { kind: "not-found" as const }

    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${initial.spaceId}, 0))`
    )
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${"unit:" + initial.unitId}, 0))`
    )

    const activeMembership = await getCondominiumMembership(
      condominiumId,
      userId
    )
    if (!activeMembership || activeMembership.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canUse(activeMembership.role)) return { kind: "forbidden" as const }

    const current = await transaction
      .select()
      .from(reservations)
      .where(
        and(
          eq(reservations.id, reservationId),
          eq(reservations.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!current) return { kind: "not-found" as const }

    const manager = canManage(activeMembership.role)
    const now = new Date()
    if (manager) {
      const canCancel =
        input.status === "cancelled" &&
        (current.status === "pending" || current.status === "approved")
      if (!canCancel && current.status !== "pending") {
        return { kind: "invalid-transition" as const }
      }
      if (input.status === "approved" && current.startAt <= now) {
        return { kind: "reservation-started" as const }
      }
    } else {
      if (current.createdByUserId !== userId) {
        return { kind: "forbidden" as const }
      }
      if (current.status !== "pending" && current.status !== "approved") {
        return { kind: "invalid-transition" as const }
      }
      if (current.startAt <= now) {
        return { kind: "reservation-started" as const }
      }
    }

    if (input.status === "approved") {
      const conflict = await transaction
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            eq(reservations.condominiumId, condominiumId),
            eq(reservations.spaceId, current.spaceId),
            ne(reservations.id, current.id),
            inArray(reservations.status, blockingStatuses),
            lt(reservations.startAt, current.endAt),
            gt(reservations.endAt, current.startAt)
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (conflict) return { kind: "time-conflict" as const }
    }

    const isCancellation = input.status === "cancelled"
    const [updated] = await transaction
      .update(reservations)
      .set({
        status: input.status,
        reviewedByUserId: isCancellation ? current.reviewedByUserId : userId,
        reviewedAt: isCancellation ? current.reviewedAt : now,
        reviewNote: input.reviewNote ?? current.reviewNote,
        updatedAt: now,
      })
      .where(eq(reservations.id, current.id))
      .returning()
    return { kind: "ok" as const, reservation: updated }
  })
}

export const RESERVATION_LIFECYCLE_BATCH_SIZE = 100

export async function advanceStaleReservationStatusesBatch(
  limit = RESERVATION_LIFECYCLE_BATCH_SIZE
) {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("Reservation lifecycle batch size must be positive.")
  }

  return advanceReservationStatusesBatch(undefined, limit)
}

async function advanceReservationStatuses(condominiumId: string) {
  await advanceReservationStatusesBatch(condominiumId)
}

async function advanceReservationStatusesBatch(
  condominiumId?: string,
  limit?: number
) {
  const now = new Date()
  const staleQuery = getDatabase()
    .select({
      id: reservations.id,
      spaceId: reservations.spaceId,
      unitId: reservations.unitId,
      status: reservations.status,
    })
    .from(reservations)
    .where(
      and(
        ...(condominiumId
          ? [eq(reservations.condominiumId, condominiumId)]
          : []),
        or(
          and(
            eq(reservations.status, "pending"),
            lte(reservations.startAt, now)
          ),
          and(eq(reservations.status, "approved"), lte(reservations.endAt, now))
        )
      )
    )
    .orderBy(reservations.spaceId, reservations.unitId, reservations.id)
  const stale =
    limit === undefined ? await staleQuery : await staleQuery.limit(limit)

  if (stale.length === 0) return 0
  return getDatabase().transaction(async (transaction) => {
    let transitioned = 0

    for (const reservation of stale) {
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${reservation.spaceId}, 0))`
      )
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${"unit:" + reservation.unitId}, 0))`
      )
      if (reservation.status === "pending") {
        const updated = await transaction
          .update(reservations)
          .set({ status: "expired", updatedAt: now })
          .where(
            and(
              eq(reservations.id, reservation.id),
              ...(condominiumId
                ? [eq(reservations.condominiumId, condominiumId)]
                : []),
              eq(reservations.status, "pending"),
              lte(reservations.startAt, now)
            )
          )
          .returning({ id: reservations.id })
          .then((rows) => rows.at(0))
        if (updated) transitioned += 1
      } else {
        const updated = await transaction
          .update(reservations)
          .set({ status: "completed", updatedAt: now })
          .where(
            and(
              eq(reservations.id, reservation.id),
              ...(condominiumId
                ? [eq(reservations.condominiumId, condominiumId)]
                : []),
              eq(reservations.status, "approved"),
              lte(reservations.endAt, now)
            )
          )
          .returning({ id: reservations.id })
          .then((rows) => rows.at(0))
        if (updated) transitioned += 1
      }
    }
    return transitioned
  })
}

async function readSchedule(policyId: string) {
  const days = await getDatabase()
    .select()
    .from(reservableSpaceSchedules)
    .where(eq(reservableSpaceSchedules.policyId, policyId))
    .orderBy(reservableSpaceSchedules.dayOfWeek)

  const scheduleIds = days.map((day) => day.id)
  const blocks = scheduleIds.length
    ? await getDatabase()
        .select({
          scheduleId: reservableSpaceBlocks.scheduleId,
          opensAt: reservableSpaceBlocks.opensAt,
          closesAt: reservableSpaceBlocks.closesAt,
        })
        .from(reservableSpaceBlocks)
        .where(inArray(reservableSpaceBlocks.scheduleId, scheduleIds))
        .orderBy(asc(reservableSpaceBlocks.opensAt))
    : []
  const blocksBySchedule = new Map<string, typeof blocks>()
  for (const block of blocks) {
    const scheduleBlocks = blocksBySchedule.get(block.scheduleId) ?? []
    scheduleBlocks.push(block)
    blocksBySchedule.set(block.scheduleId, scheduleBlocks)
  }

  return days.map((day) => ({
    ...day,
    blocks: (blocksBySchedule.get(day.id) ?? []).map(
      ({ opensAt, closesAt }) => ({ opensAt, closesAt })
    ),
  }))
}

function scheduleMatchesPolicy(
  schedule: ReplaceScheduleInput,
  blockMode: "hourly" | "predefined"
) {
  return schedule.days.every((day) => {
    if (day.mode !== "available") return true
    const blocks = day.blocks ?? []
    return blockMode === "hourly" ? blocks.length === 0 : blocks.length > 0
  })
}
