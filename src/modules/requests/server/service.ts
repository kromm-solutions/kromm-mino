import { and, desc, eq } from "drizzle-orm"
import { getCondominiumMembership } from "@/modules/condominiums/server/access"
import { getDatabase } from "@/server/db"
import { requests } from "@/server/db/schema"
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

  const [createdRequest] = await getDatabase()
    .insert(requests)
    .values({ ...input, condominiumId, createdByUserId: userId })
    .returning()

  return createdRequest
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
