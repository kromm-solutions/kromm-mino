import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  sql,
} from "drizzle-orm"
import { getDatabase, type Database } from "@server/db"
import {
  condominiumInvitations,
  condominiumMemberships,
  condominiums,
  plans,
  user,
} from "@server/db/schema"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import type {
  CreatePlanInput,
  UpdateCondominiumPlanInput,
  UpdatePlanInput,
} from "./validation"

type QueryExecutor = Pick<Database, "select" | "update" | "insert">

export const DEFAULT_FALLBACK_SEATS = 5
export const DEFAULT_FALLBACK_STORAGE_BYTES = 1_073_741_824 // 1 GB

const ACTIVE_INVITATION_STATUSES = [
  "pending",
  "provider_unconfigured",
  "delivery_failed",
  "delivery_uncertain",
] as const

export type CondominiumSeatSummary = {
  planId: string | null
  planCode: string | null
  planName: string
  seatLimitOverride: number | null
  seatLimit: number | null
  activeMembers: number
  activeInvitations: number
  usedSeats: number
  availableSeats: number | null
  isAtLimit: boolean
}

export async function isPlatformAdmin(userId: string) {
  const row = await getDatabase()
    .select({ isPlatformAdmin: user.isPlatformAdmin })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
    .then((rows) => rows.at(0))
  return row?.isPlatformAdmin ?? false
}

export function resolveSeatLimit(input: {
  seatLimitOverride: number | null
  planMaxSeats: number | null
  hasAssignedPlan: boolean
  fallbackMaxSeats: number | null
  hasFallbackPlan: boolean
}): number | null {
  if (input.seatLimitOverride !== null) return input.seatLimitOverride
  if (input.hasAssignedPlan) return input.planMaxSeats
  if (input.hasFallbackPlan) return input.fallbackMaxSeats
  return DEFAULT_FALLBACK_SEATS
}

export function computeSeatMetrics(input: {
  seatLimit: number | null
  activeMembers: number
  activeInvitations: number
}) {
  const usedSeats = input.activeMembers + input.activeInvitations
  const availableSeats =
    input.seatLimit === null ? null : Math.max(0, input.seatLimit - usedSeats)

  return {
    usedSeats,
    availableSeats,
    isAtLimit: input.seatLimit !== null && usedSeats >= input.seatLimit,
  }
}

export async function getDefaultPlan(executor: QueryExecutor) {
  return executor
    .select({
      id: plans.id,
      code: plans.code,
      name: plans.name,
      maxSeats: plans.maxSeats,
    })
    .from(plans)
    .where(and(eq(plans.isDefault, true), eq(plans.isActive, true)))
    .limit(1)
    .then((rows) => rows.at(0) ?? null)
}

export async function getCondominiumSeatSummary(
  executor: QueryExecutor,
  condominiumId: string,
  now = new Date()
): Promise<CondominiumSeatSummary | null> {
  const condo = await executor
    .select({
      id: condominiums.id,
      planId: condominiums.planId,
      seatLimitOverride: condominiums.seatLimitOverride,
      resolvedPlanId: plans.id,
      planCode: plans.code,
      planName: plans.name,
      planMaxSeats: plans.maxSeats,
    })
    .from(condominiums)
    .leftJoin(plans, eq(condominiums.planId, plans.id))
    .where(eq(condominiums.id, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))

  if (!condo) return null

  const fallbackPlan = condo.resolvedPlanId
    ? null
    : await getDefaultPlan(executor)

  const planId = condo.resolvedPlanId ?? fallbackPlan?.id ?? null
  const planCode = condo.planCode ?? fallbackPlan?.code ?? null
  const planName = condo.planName ?? fallbackPlan?.name ?? "Sin plan"
  const seatLimit = resolveSeatLimit({
    seatLimitOverride: condo.seatLimitOverride,
    planMaxSeats: condo.planMaxSeats,
    hasAssignedPlan: Boolean(condo.resolvedPlanId),
    fallbackMaxSeats: fallbackPlan?.maxSeats ?? null,
    hasFallbackPlan: Boolean(fallbackPlan),
  })

  const [memberRow] = await executor
    .select({ count: count() })
    .from(condominiumMemberships)
    .where(
      and(
        eq(condominiumMemberships.condominiumId, condominiumId),
        isNull(condominiumMemberships.revokedAt)
      )
    )

  const [invitationRow] = await executor
    .select({ count: count() })
    .from(condominiumInvitations)
    .where(
      and(
        eq(condominiumInvitations.condominiumId, condominiumId),
        inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES),
        gt(condominiumInvitations.expiresAt, now)
      )
    )

  const activeMembers = Number(memberRow.count)
  const activeInvitations = Number(invitationRow.count)
  const metrics = computeSeatMetrics({
    seatLimit,
    activeMembers,
    activeInvitations,
  })

  return {
    planId,
    planCode,
    planName,
    seatLimitOverride: condo.seatLimitOverride,
    seatLimit,
    activeMembers,
    activeInvitations,
    ...metrics,
  }
}

export async function listPlatformOverview() {
  const db = getDatabase()
  const now = new Date()

  const [
    planRows,
    condoRows,
    memberCounts,
    invitationCounts,
    ownerRows,
    userRows,
    userMembershipCounts,
  ] = await Promise.all([
    db
      .select()
      .from(plans)
      .orderBy(desc(plans.isDefault), asc(plans.maxSeats), asc(plans.name)),
    db
      .select({
        id: condominiums.id,
        name: condominiums.name,
        planId: condominiums.planId,
        seatLimitOverride: condominiums.seatLimitOverride,
        createdAt: condominiums.createdAt,
        planCode: plans.code,
        planName: plans.name,
        planMaxSeats: plans.maxSeats,
      })
      .from(condominiums)
      .leftJoin(plans, eq(condominiums.planId, plans.id))
      .orderBy(desc(condominiums.createdAt)),
    db
      .select({
        condominiumId: condominiumMemberships.condominiumId,
        count: count(),
      })
      .from(condominiumMemberships)
      .where(isNull(condominiumMemberships.revokedAt))
      .groupBy(condominiumMemberships.condominiumId),
    db
      .select({
        condominiumId: condominiumInvitations.condominiumId,
        count: count(),
      })
      .from(condominiumInvitations)
      .where(
        and(
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES),
          gt(condominiumInvitations.expiresAt, now)
        )
      )
      .groupBy(condominiumInvitations.condominiumId),
    db
      .select({
        condominiumId: condominiumMemberships.condominiumId,
        name: user.name,
        email: user.email,
      })
      .from(condominiumMemberships)
      .innerJoin(user, eq(condominiumMemberships.userId, user.id))
      .where(
        and(
          eq(condominiumMemberships.role, "owner"),
          isNull(condominiumMemberships.revokedAt)
        )
      ),
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        isPlatformAdmin: user.isPlatformAdmin,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.isPlatformAdmin), desc(user.createdAt)),
    db
      .select({
        userId: condominiumMemberships.userId,
        count: count(),
      })
      .from(condominiumMemberships)
      .where(isNull(condominiumMemberships.revokedAt))
      .groupBy(condominiumMemberships.userId),
  ])

  const defaultPlan =
    planRows.find((plan) => plan.isDefault && plan.isActive) ?? null
  const memberCountByCondo = new Map(
    memberCounts.map((row) => [row.condominiumId, Number(row.count)])
  )
  const invitationCountByCondo = new Map(
    invitationCounts.map((row) => [row.condominiumId, Number(row.count)])
  )
  const membershipCountByUser = new Map(
    userMembershipCounts.map((row) => [row.userId, Number(row.count)])
  )
  const ownersByCondo = new Map<
    string,
    Array<{ name: string; email: string }>
  >()
  for (const owner of ownerRows) {
    const list = ownersByCondo.get(owner.condominiumId) ?? []
    list.push({ name: owner.name, email: owner.email })
    ownersByCondo.set(owner.condominiumId, list)
  }

  return {
    plans: planRows,
    condominiums: condoRows.map((condo) => {
      const resolvedPlanId = condo.planId ?? defaultPlan?.id ?? null
      const resolvedPlanCode = condo.planCode ?? defaultPlan?.code ?? null
      const resolvedPlanName = condo.planName ?? defaultPlan?.name ?? "Sin plan"
      const seatLimit =
        condo.seatLimitOverride !== null
          ? condo.seatLimitOverride
          : condo.planId
            ? condo.planMaxSeats
            : defaultPlan
              ? defaultPlan.maxSeats
              : DEFAULT_FALLBACK_SEATS
      const activeMembers = memberCountByCondo.get(condo.id) ?? 0
      const activeInvitations = invitationCountByCondo.get(condo.id) ?? 0
      const usedSeats = activeMembers + activeInvitations

      return {
        id: condo.id,
        name: condo.name,
        createdAt: condo.createdAt,
        planId: resolvedPlanId,
        planCode: resolvedPlanCode,
        planName: resolvedPlanName,
        seatLimitOverride: condo.seatLimitOverride,
        seatLimit,
        activeMembers,
        activeInvitations,
        usedSeats,
        availableSeats:
          seatLimit === null ? null : Math.max(0, seatLimit - usedSeats),
        owners: ownersByCondo.get(condo.id) ?? [],
      }
    }),
    users: userRows.map((entry) => ({
      ...entry,
      activeMemberships: membershipCountByUser.get(entry.id) ?? 0,
    })),
  }
}

export async function createPlan(input: CreatePlanInput) {
  const db = getDatabase()
  return db.transaction(async (transaction) => {
    const existing = await transaction
      .select({ id: plans.id })
      .from(plans)
      .where(eq(plans.code, input.code))
      .limit(1)
      .then((rows) => rows.at(0))
    if (existing) return { kind: "duplicate-code" as const }

    if (input.isDefault) {
      await transaction
        .update(plans)
        .set({ isDefault: false, updatedAt: new Date() })
    }

    const [plan] = await transaction
      .insert(plans)
      .values({
        code: input.code,
        name: input.name,
        description: input.description,
        maxSeats: input.maxSeats,
        maxStorageBytes:
          input.maxStorageBytes !== undefined
            ? input.maxStorageBytes
            : DEFAULT_FALLBACK_STORAGE_BYTES,
        isDefault: input.isDefault,
        isActive: input.isActive,
      })
      .returning()

    return { kind: "ok" as const, plan }
  })
}

export async function updatePlan(planId: string, input: UpdatePlanInput) {
  const db = getDatabase()
  return db.transaction(async (transaction) => {
    const existing = await transaction
      .select()
      .from(plans)
      .where(eq(plans.id, planId))
      .limit(1)
      .then((rows) => rows.at(0))
    if (!existing) return { kind: "not-found" as const }

    if (input.isDefault === true) {
      await transaction
        .update(plans)
        .set({ isDefault: false, updatedAt: new Date() })
    }

    const [plan] = await transaction
      .update(plans)
      .set({
        name: input.name ?? existing.name,
        description: input.description ?? existing.description,
        maxSeats:
          input.maxSeats !== undefined ? input.maxSeats : existing.maxSeats,
        maxStorageBytes:
          input.maxStorageBytes !== undefined
            ? input.maxStorageBytes
            : existing.maxStorageBytes,
        isDefault: input.isDefault ?? existing.isDefault,
        isActive: input.isActive ?? existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(plans.id, planId))
      .returning()

    return { kind: "ok" as const, plan }
  })
}

export async function updateCondominiumPlan(
  condominiumId: string,
  input: UpdateCondominiumPlanInput
) {
  const db = getDatabase()
  if (input.planId !== null) {
    const plan = await db
      .select({ id: plans.id })
      .from(plans)
      .where(eq(plans.id, input.planId))
      .limit(1)
      .then((rows) => rows.at(0))
    if (!plan) return { kind: "plan-not-found" as const }
  }

  const updated = await db
    .update(condominiums)
    .set({
      planId: input.planId,
      seatLimitOverride: input.seatLimitOverride,
      ...(input.storageLimitOverrideBytes !== undefined
        ? { storageLimitOverrideBytes: input.storageLimitOverrideBytes }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(condominiums.id, condominiumId))
    .returning({ id: condominiums.id })
    .then((rows) => rows.at(0))

  if (!updated) return { kind: "not-found" as const }

  const seats = await getCondominiumSeatSummary(db, condominiumId)
  return { kind: "ok" as const, seats }
}

export async function updateUserPlatformAdmin(
  targetUserId: string,
  actorUserId: string,
  isAdmin: boolean
) {
  if (targetUserId === actorUserId && !isAdmin) {
    return { kind: "cannot-self-demote" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(sql`select pg_advisory_xact_lock(492017)`)

    const target = await transaction
      .select({ id: user.id, isPlatformAdmin: user.isPlatformAdmin })
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1)
      .then((rows) => rows.at(0))

    if (!target) return { kind: "not-found" as const }

    if (target.isPlatformAdmin && !isAdmin) {
      const [adminCount] = await transaction
        .select({ count: count() })
        .from(user)
        .where(eq(user.isPlatformAdmin, true))
      if (Number(adminCount.count) < 2) {
        return { kind: "last-platform-admin" as const }
      }
    }

    const [updated] = await transaction
      .update(user)
      .set({ isPlatformAdmin: isAdmin, updatedAt: new Date() })
      .where(eq(user.id, targetUserId))
      .returning({
        id: user.id,
        isPlatformAdmin: user.isPlatformAdmin,
      })

    return { kind: "ok" as const, user: updated }
  })
}

export async function getCondominiumPlanOverview(
  condominiumId: string,
  actorUserId: string
) {
  const membership = await getCondominiumMembership(condominiumId, actorUserId)
  if (!membership) return { kind: "not-found" as const }

  const db = getDatabase()
  const [seats, availablePlans] = await Promise.all([
    getCondominiumSeatSummary(db, condominiumId),
    db
      .select({
        id: plans.id,
        code: plans.code,
        name: plans.name,
        description: plans.description,
        maxSeats: plans.maxSeats,
        isDefault: plans.isDefault,
      })
      .from(plans)
      .where(eq(plans.isActive, true))
      .orderBy(desc(plans.isDefault), asc(plans.maxSeats), asc(plans.name)),
  ])

  if (!seats) return { kind: "not-found" as const }
  return { kind: "ok" as const, seats, plans: availablePlans }
}
