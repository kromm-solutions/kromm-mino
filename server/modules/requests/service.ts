import { and, desc, eq } from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import { condominiumUnits, requests, unitMemberships } from "@server/db/schema"
import type { CreateRequestInput, UpdateRequestInput } from "./validation"

export async function listRequests(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null

  const filters = [eq(requests.condominiumId, condominiumId)]
  if (membership.role === "resident") {
    filters.push(eq(requests.createdByUserId, userId))
  }

  return getDatabase()
    .select()
    .from(requests)
    .where(and(...filters))
    .orderBy(desc(requests.createdAt))
}

export async function createRequest(
  condominiumId: string,
  userId: string,
  input: CreateRequestInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null

  const unitId = input.unitId ?? null
  if (unitId) {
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
    if (!unit) return { kind: "unit-not-found" as const }
  }

  if (membership.role === "resident") {
    if (!unitId) return { kind: "unit-required" as const }

    const [unitMembership] = await getDatabase()
      .select({ id: unitMemberships.id })
      .from(unitMemberships)
      .where(
        and(
          eq(unitMemberships.unitId, unitId),
          eq(unitMemberships.condominiumMembershipId, membership.id)
        )
      )
      .limit(1)
    if (!unitMembership) return { kind: "unit-not-assigned" as const }
  }

  const [createdRequest] = await getDatabase()
    .insert(requests)
    .values({
      ...input,
      unitId,
      condominiumId,
      createdByUserId: userId,
    })
    .returning()

  return { kind: "ok" as const, request: createdRequest }
}

export async function updateRequestStatus(
  condominiumId: string,
  requestId: string,
  userId: string,
  input: UpdateRequestInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership || membership.role === "resident") return null

  const [updatedRequest] = await getDatabase()
    .update(requests)
    .set({ status: input.status, updatedAt: new Date() })
    .where(
      and(eq(requests.id, requestId), eq(requests.condominiumId, condominiumId))
    )
    .returning()

  return updatedRequest ?? null
}
