import { and, desc, eq } from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import {
  condominiumMemberships,
  condominiumUnits,
  unitMemberships,
  user,
} from "@server/db/schema"
import type { AssignUnitMemberInput, CreateUnitInput } from "./validation"

export async function listUnits(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const database = getDatabase()
  const units =
    membership.role === "resident"
      ? await database
          .select({
            id: condominiumUnits.id,
            building: condominiumUnits.building,
            number: condominiumUnits.number,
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
              eq(unitMemberships.condominiumMembershipId, membership.id)
            )
          )
          .orderBy(condominiumUnits.building, condominiumUnits.number)
      : await database
          .select({
            id: condominiumUnits.id,
            building: condominiumUnits.building,
            number: condominiumUnits.number,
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
  if (membership.role === "resident") return { kind: "forbidden" as const }

  const [unit] = await getDatabase()
    .insert(condominiumUnits)
    .values({
      condominiumId,
      building: input.building ?? "Principal",
      number: input.number,
      floor: input.floor,
    })
    .onConflictDoNothing()
    .returning()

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
  if (actor.role === "resident") return { kind: "forbidden" as const }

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
        eq(condominiumMemberships.condominiumId, condominiumId)
      )
    )
    .orderBy(desc(unitMemberships.createdAt))

  return { kind: "ok" as const, members }
}

export async function assignUnitMember(
  condominiumId: string,
  unitId: string,
  actorUserId: string,
  input: AssignUnitMemberInput
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (actor.role === "resident") return { kind: "forbidden" as const }
  if (actor.role === "manager" && input.role === "owner") {
    return { kind: "forbidden" as const }
  }

  const unit = await findUnit(condominiumId, unitId)
  if (!unit) return { kind: "not-found" as const }

  const [targetMembership] = await getDatabase()
    .select({ id: condominiumMemberships.id })
    .from(condominiumMemberships)
    .innerJoin(user, eq(condominiumMemberships.userId, user.id))
    .where(
      and(
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(user.email, input.email)
      )
    )
    .limit(1)
  if (!targetMembership) return { kind: "member-not-found" as const }

  const [unitMembership] = await getDatabase()
    .insert(unitMemberships)
    .values({
      unitId,
      condominiumMembershipId: targetMembership.id,
      role: input.role,
    })
    .onConflictDoNothing()
    .returning({ id: unitMemberships.id, role: unitMemberships.role })

  if (!unitMembership) return { kind: "already-assigned" as const }
  return { kind: "ok" as const, unitMembership }
}

async function findUnit(condominiumId: string, unitId: string) {
  const [unit] = await getDatabase()
    .select({ id: condominiumUnits.id })
    .from(condominiumUnits)
    .where(
      and(
        eq(condominiumUnits.id, unitId),
        eq(condominiumUnits.condominiumId, condominiumId)
      )
    )
    .limit(1)
  return unit ?? null
}
