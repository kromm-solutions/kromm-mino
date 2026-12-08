import { and, desc, eq, gt, isNull, lte, or, sql } from "drizzle-orm"
import {
  canManageCondominium,
  getCondominiumMembership,
} from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import {
  condominiumMemberships,
  condominiumUnits,
  unitMemberships,
  user,
} from "@server/db/schema"
import type {
  AssignUnitMemberInput,
  CreateUnitInput,
  UpdateUnitInput,
} from "./validation"

export async function listUnits(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (
    !canManageCondominium(membership.role) &&
    membership.role !== "resident"
  ) {
    return { kind: "forbidden" as const }
  }

  const database = getDatabase()
  const now = new Date()
  const units =
    membership.role === "resident"
      ? await database
          .select({
            id: condominiumUnits.id,
            building: condominiumUnits.building,
            number: condominiumUnits.number,
            code: condominiumUnits.code,
            area: condominiumUnits.area,
            coefficient: condominiumUnits.coefficient,
            status: condominiumUnits.status,
            floor: condominiumUnits.floor,
            createdAt: condominiumUnits.createdAt,
          })
          .from(unitMemberships)
          .innerJoin(
            condominiumUnits,
            eq(unitMemberships.unitId, condominiumUnits.id)
          )
          .where(
            and(
              eq(condominiumUnits.condominiumId, condominiumId),
              eq(condominiumUnits.status, "active"),
              eq(unitMemberships.condominiumMembershipId, membership.id),
              isNull(unitMemberships.revokedAt),
              lte(unitMemberships.validFrom, now),
              or(
                isNull(unitMemberships.validUntil),
                gt(unitMemberships.validUntil, now)
              )
            )
          )
          .orderBy(condominiumUnits.building, condominiumUnits.number)
      : await database
          .select({
            id: condominiumUnits.id,
            building: condominiumUnits.building,
            number: condominiumUnits.number,
            code: condominiumUnits.code,
            area: condominiumUnits.area,
            coefficient: condominiumUnits.coefficient,
            status: condominiumUnits.status,
            floor: condominiumUnits.floor,
            createdAt: condominiumUnits.createdAt,
          })
          .from(condominiumUnits)
          .where(eq(condominiumUnits.condominiumId, condominiumId))
          .orderBy(condominiumUnits.building, condominiumUnits.number)

  return { kind: "ok" as const, units }
}

export async function createUnit(
  condominiumId: string,
  userId: string,
  input: CreateUnitInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const unit = await getDatabase()
    .insert(condominiumUnits)
    .values({
      condominiumId,
      building: input.building ?? "Principal",
      number: input.number,
      code: input.code ?? `${input.building ?? "Principal"}-${input.number}`,
      area: input.area ?? "0.00",
      coefficient: input.coefficient ?? "0",
      status: input.status ?? "active",
      floor: input.floor,
    })
    .onConflictDoNothing()
    .returning()
    .then((rows) => rows.at(0))

  if (!unit) return { kind: "duplicate" as const }
  return { kind: "ok" as const, unit }
}

export async function updateUnit(
  condominiumId: string,
  unitId: string,
  userId: string,
  input: UpdateUnitInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const existing = await findUnit(condominiumId, unitId)
  if (!existing) return { kind: "not-found" as const }

  const unit = await getDatabase()
    .update(condominiumUnits)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(condominiumUnits.id, unitId))
    .returning()
    .then((rows) => rows.at(0))
  if (!unit) return { kind: "duplicate" as const }
  return { kind: "ok" as const, unit }
}

export async function listUnitMembers(
  condominiumId: string,
  unitId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }

  const unit = await findUnit(condominiumId, unitId)
  if (!unit) return { kind: "not-found" as const }

  const members = await getDatabase()
    .select({
      id: unitMemberships.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: unitMemberships.role,
      assignedAt: unitMemberships.createdAt,
    })
    .from(unitMemberships)
    .innerJoin(
      condominiumMemberships,
      eq(unitMemberships.condominiumMembershipId, condominiumMemberships.id)
    )
    .innerJoin(user, eq(condominiumMemberships.userId, user.id))
    .where(
      and(
        eq(unitMemberships.unitId, unitId),
        eq(condominiumMemberships.condominiumId, condominiumId),
        isNull(condominiumMemberships.revokedAt),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, new Date()),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, new Date())
        )
      )
    )
    .orderBy(desc(unitMemberships.createdAt))

  return { kind: "ok" as const, members }
}

export async function listCondominiumMemberUnits(
  condominiumId: string,
  membershipId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }

  const targetMembership = await getDatabase()
    .select({ id: condominiumMemberships.id })
    .from(condominiumMemberships)
    .where(
      and(
        eq(condominiumMemberships.id, membershipId),
        eq(condominiumMemberships.condominiumId, condominiumId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!targetMembership) return { kind: "not-found" as const }

  const assignments = await getDatabase()
    .select({
      id: unitMemberships.id,
      unitId: condominiumUnits.id,
      building: condominiumUnits.building,
      number: condominiumUnits.number,
      code: condominiumUnits.code,
      role: unitMemberships.role,
      validFrom: unitMemberships.validFrom,
      validUntil: unitMemberships.validUntil,
      revokedAt: unitMemberships.revokedAt,
      createdAt: unitMemberships.createdAt,
    })
    .from(unitMemberships)
    .innerJoin(
      condominiumUnits,
      eq(unitMemberships.unitId, condominiumUnits.id)
    )
    .where(
      and(
        eq(condominiumUnits.condominiumId, condominiumId),
        eq(unitMemberships.condominiumMembershipId, targetMembership.id)
      )
    )
    .orderBy(desc(unitMemberships.createdAt))

  return { kind: "ok" as const, assignments }
}

export async function assignUnitMember(
  condominiumId: string,
  unitId: string,
  actorUserId: string,
  input: AssignUnitMemberInput
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }
  if (actor.role === "manager" && input.role === "owner") {
    return { kind: "forbidden" as const }
  }

  const unit = await findUnit(condominiumId, unitId)
  if (!unit) return { kind: "not-found" as const }

  const targetMembership = await getDatabase()
    .select({ id: condominiumMemberships.id })
    .from(condominiumMemberships)
    .innerJoin(user, eq(condominiumMemberships.userId, user.id))
    .where(
      and(
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(user.email, input.email),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!targetMembership) return { kind: "member-not-found" as const }

  const unitMembership = await getDatabase().transaction(
    async (transaction) => {
      await transaction.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${unitId}, 0))`
      )
      const validFrom = input.validFrom ? new Date(input.validFrom) : new Date()
      const validUntil = input.validUntil ? new Date(input.validUntil) : null
      const existing = await transaction
        .select({ id: unitMemberships.id })
        .from(unitMemberships)
        .where(
          and(
            eq(unitMemberships.unitId, unitId),
            eq(unitMemberships.condominiumMembershipId, targetMembership.id),
            isNull(unitMemberships.revokedAt),
            or(
              isNull(unitMemberships.validUntil),
              gt(unitMemberships.validUntil, validFrom)
            ),
            validUntil
              ? sql`${unitMemberships.validFrom} < ${validUntil}`
              : sql`true`
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (existing) return null

      const created = await transaction
        .insert(unitMemberships)
        .values({
          unitId,
          condominiumMembershipId: targetMembership.id,
          role: input.role,
          validFrom,
          validUntil,
        })
        .returning({ id: unitMemberships.id, role: unitMemberships.role })
        .then((rows) => rows.at(0))
      return created
    }
  )

  if (!unitMembership) return { kind: "already-assigned" as const }
  return { kind: "ok" as const, unitMembership }
}

export async function revokeUnitMember(
  condominiumId: string,
  unitId: string,
  unitMembershipId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }

  const membership = await getDatabase()
    .select({ id: unitMemberships.id, role: unitMemberships.role })
    .from(unitMemberships)
    .innerJoin(
      condominiumUnits,
      eq(unitMemberships.unitId, condominiumUnits.id)
    )
    .where(
      and(
        eq(unitMemberships.id, unitMembershipId),
        eq(unitMemberships.unitId, unitId),
        eq(condominiumUnits.condominiumId, condominiumId),
        isNull(unitMemberships.revokedAt)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!membership) return { kind: "not-found" as const }
  if (actor.role === "manager" && membership.role === "owner") {
    return { kind: "forbidden" as const }
  }

  await getDatabase()
    .update(unitMemberships)
    .set({ revokedAt: new Date(), revokedByUserId: actorUserId })
    .where(eq(unitMemberships.id, unitMembershipId))
  return { kind: "ok" as const }
}

async function findUnit(condominiumId: string, unitId: string) {
  const unit = await getDatabase()
    .select({ id: condominiumUnits.id })
    .from(condominiumUnits)
    .where(
      and(
        eq(condominiumUnits.id, unitId),
        eq(condominiumUnits.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  return unit
}
