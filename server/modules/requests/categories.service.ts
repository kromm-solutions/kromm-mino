import { and, eq, inArray } from "drizzle-orm"
import {
  canManageCondominium,
  getCondominiumMembership,
} from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import { requestCategories } from "@server/db/schema"
import type {
  CreateRequestCategoryInput,
  UpdateRequestCategoryInput,
} from "./validation"

export async function listRequestCategories(
  condominiumId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null

  const filters = [eq(requestCategories.condominiumId, condominiumId)]
  if (membership.role === "resident") {
    filters.push(
      eq(requestCategories.status, "active"),
      eq(requestCategories.isInternal, false)
    )
  } else if (membership.role === "finance") {
    filters.push(inArray(requestCategories.group, ["finance", "all"]))
  } else if (membership.role === "security") {
    filters.push(inArray(requestCategories.group, ["security", "all"]))
  } else if (!canManageCondominium(membership.role)) {
    return null
  }

  return getDatabase()
    .select()
    .from(requestCategories)
    .where(and(...filters))
    .orderBy(requestCategories.name)
}

export async function createRequestCategory(
  condominiumId: string,
  userId: string,
  input: CreateRequestCategoryInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const category = await getDatabase()
    .insert(requestCategories)
    .values({ condominiumId, ...input })
    .onConflictDoNothing()
    .returning()
    .then((rows) => rows.at(0))

  if (!category) return { kind: "duplicate" as const }
  return { kind: "ok" as const, category }
}

export async function updateRequestCategory(
  condominiumId: string,
  categoryId: string,
  userId: string,
  input: UpdateRequestCategoryInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const category = await getDatabase()
    .update(requestCategories)
    .set({ ...input, updatedAt: new Date() })
    .where(
      and(
        eq(requestCategories.id, categoryId),
        eq(requestCategories.condominiumId, condominiumId)
      )
    )
    .returning()
    .then((rows) => rows.at(0))

  if (!category) return { kind: "not-found" as const }
  return { kind: "ok" as const, category }
}
