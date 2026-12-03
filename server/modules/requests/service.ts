import { and, desc, eq, gt, inArray, isNull, lte, or } from "drizzle-orm"
import {
  canAccessCaseGroup,
  canManageCondominium,
  eligibleCaseAssigneeRoles,
  getCondominiumMembership,
} from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import {
  condominiumMemberships,
  condominiumUnits,
  requestActivities,
  requestCategories,
  requests,
  requestStatus,
  unitMemberships,
  user,
} from "@server/db/schema"
import type {
  CreateRequestCommentInput,
  CreateRequestInput,
  UpdateRequestInput,
} from "./validation"

type RequestStatus = (typeof requestStatus.enumValues)[number]

const allowedStatusTransitions: Record<RequestStatus, RequestStatus[]> = {
  new: ["in_progress", "closed"],
  in_progress: ["new", "resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: ["in_progress"],
}

export async function listRequests(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null
  if (
    !canManageCondominium(membership.role) &&
    membership.role !== "resident" &&
    membership.role !== "finance" &&
    membership.role !== "security"
  ) {
    return null
  }

  const filters = [eq(requests.condominiumId, condominiumId)]
  if (membership.role === "resident") {
    filters.push(eq(requests.createdByUserId, userId))
  } else if (membership.role === "finance") {
    filters.push(inArray(requestCategories.group, ["finance", "all"]))
  } else if (membership.role === "security") {
    filters.push(inArray(requestCategories.group, ["security", "all"]))
  }

  const rows = await getDatabase()
    .select({ request: requests })
    .from(requests)
    .innerJoin(requestCategories, eq(requests.categoryId, requestCategories.id))
    .where(and(...filters))
    .orderBy(desc(requests.createdAt))
  return rows.map((row) => row.request)
}

export async function getRequest(
  condominiumId: string,
  requestId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null
  if (
    !canManageCondominium(membership.role) &&
    membership.role !== "resident" &&
    membership.role !== "finance" &&
    membership.role !== "security"
  ) {
    return null
  }

  const filters = [
    eq(requests.id, requestId),
    eq(requests.condominiumId, condominiumId),
  ]
  if (membership.role === "resident") {
    filters.push(eq(requests.createdByUserId, userId))
  } else if (membership.role === "finance") {
    filters.push(inArray(requestCategories.group, ["finance", "all"]))
  } else if (membership.role === "security") {
    filters.push(inArray(requestCategories.group, ["security", "all"]))
  }

  const [row] = await getDatabase()
    .select({ request: requests })
    .from(requests)
    .innerJoin(requestCategories, eq(requests.categoryId, requestCategories.id))
    .where(and(...filters))
    .limit(1)

  return row?.request ?? null
}

export async function getRequestActivity(
  condominiumId: string,
  requestId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null
  const request = await getRequest(condominiumId, requestId, userId)
  if (!request) return null

  const filters = [
    eq(requestActivities.condominiumId, condominiumId),
    eq(requestActivities.requestId, requestId),
  ]
  if (membership.role === "resident") {
    filters.push(eq(requestActivities.isInternal, false))
  }

  return getDatabase()
    .select({
      id: requestActivities.id,
      type: requestActivities.type,
      fromStatus: requestActivities.fromStatus,
      toStatus: requestActivities.toStatus,
      fromAssigneeMembershipId: requestActivities.fromAssigneeMembershipId,
      toAssigneeMembershipId: requestActivities.toAssigneeMembershipId,
      note: requestActivities.note,
      createdAt: requestActivities.createdAt,
      actorUserId: user.id,
      actorName: user.name,
    })
    .from(requestActivities)
    .innerJoin(user, eq(requestActivities.actorUserId, user.id))
    .where(and(...filters))
    .orderBy(desc(requestActivities.createdAt))
}

export async function addRequestComment(
  condominiumId: string,
  requestId: string,
  userId: string,
  input: CreateRequestCommentInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership || membership.role !== "resident") return null

  const request = await getRequest(condominiumId, requestId, userId)
  if (!request) return null

  const [comment] = await getDatabase()
    .insert(requestActivities)
    .values({
      condominiumId,
      requestId,
      actorUserId: userId,
      type: "commented",
      isInternal: false,
      note: input.message,
    })
    .returning({
      id: requestActivities.id,
      createdAt: requestActivities.createdAt,
    })

  return comment
}

export async function createRequest(
  condominiumId: string,
  userId: string,
  input: CreateRequestInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null
  if (
    !canManageCondominium(membership.role) &&
    membership.role !== "resident" &&
    membership.role !== "finance" &&
    membership.role !== "security"
  ) {
    return null
  }

  const [category] = await getDatabase()
    .select()
    .from(requestCategories)
    .where(
      and(
        eq(requestCategories.id, input.categoryId),
        eq(requestCategories.condominiumId, condominiumId),
        eq(requestCategories.status, "active")
      )
    )
    .limit(1)
  if (!category) return { kind: "category-not-found" as const }
  if (
    !canAccessCaseGroup(membership.role, category.group, category.isInternal)
  ) {
    return { kind: "category-forbidden" as const }
  }

  const unitId = input.unitId ?? null
  if (unitId) {
    const [unit] = await getDatabase()
      .select({ id: condominiumUnits.id })
      .from(condominiumUnits)
      .where(
        and(
          eq(condominiumUnits.id, unitId),
          eq(condominiumUnits.condominiumId, condominiumId),
          eq(condominiumUnits.status, "active")
        )
      )
      .limit(1)
    if (!unit) return { kind: "unit-not-found" as const }
  }

  if (membership.role === "resident") {
    if (!unitId) return { kind: "unit-required" as const }

    const now = new Date()
    const [unitMembership] = await getDatabase()
      .select({ id: unitMemberships.id })
      .from(unitMemberships)
      .where(
        and(
          eq(unitMemberships.unitId, unitId),
          eq(unitMemberships.condominiumMembershipId, membership.id),
          isNull(unitMemberships.revokedAt),
          lte(unitMemberships.validFrom, now),
          or(
            isNull(unitMemberships.validUntil),
            gt(unitMemberships.validUntil, now)
          )
        )
      )
      .limit(1)
    if (!unitMembership) return { kind: "unit-not-assigned" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    const [createdRequest] = await transaction
      .insert(requests)
      .values({
        ...input,
        unitId,
        condominiumId,
        createdByUserId: userId,
      })
      .returning()

    await transaction.insert(requestActivities).values({
      condominiumId,
      requestId: createdRequest.id,
      actorUserId: userId,
      type: "created",
      toStatus: "new",
      note: "Solicitud creada",
    })

    return { kind: "ok" as const, request: createdRequest }
  })
}

export async function updateRequest(
  condominiumId: string,
  requestId: string,
  userId: string,
  input: UpdateRequestInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership || membership.role === "resident") {
    return { kind: "not-found" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    const [row] = await transaction
      .select({
        request: requests,
        group: requestCategories.group,
        isInternal: requestCategories.isInternal,
      })
      .from(requests)
      .innerJoin(
        requestCategories,
        eq(requests.categoryId, requestCategories.id)
      )
      .where(
        and(
          eq(requests.id, requestId),
          eq(requests.condominiumId, condominiumId)
        )
      )
      .limit(1)
    if (!row) return { kind: "not-found" as const }
    if (!canAccessCaseGroup(membership.role, row.group, row.isInternal)) {
      return { kind: "not-found" as const }
    }
    const current = row.request

    const nextStatus = input.status ?? current.status
    const statusChanged = nextStatus !== current.status
    if (
      statusChanged &&
      !allowedStatusTransitions[current.status].includes(nextStatus)
    ) {
      return {
        kind: "invalid-transition" as const,
        from: current.status,
        to: nextStatus,
      }
    }

    let nextAssigneeMembershipId = current.assigneeMembershipId
    if (input.assigneeEmail !== undefined) {
      if (input.assigneeEmail === null) {
        nextAssigneeMembershipId = null
      } else {
        const [assignee] = await transaction
          .select({ id: condominiumMemberships.id })
          .from(condominiumMemberships)
          .innerJoin(user, eq(condominiumMemberships.userId, user.id))
          .where(
            and(
              eq(condominiumMemberships.condominiumId, condominiumId),
              eq(user.email, input.assigneeEmail),
              isNull(condominiumMemberships.revokedAt),
              inArray(
                condominiumMemberships.role,
                eligibleCaseAssigneeRoles(row.group)
              )
            )
          )
          .limit(1)
        if (!assignee) return { kind: "assignee-not-found" as const }
        nextAssigneeMembershipId = assignee.id
      }
    }

    const assigneeChanged =
      nextAssigneeMembershipId !== current.assigneeMembershipId
    if (!statusChanged && !assigneeChanged) {
      if (input.note) {
        await transaction.insert(requestActivities).values({
          condominiumId,
          requestId,
          actorUserId: userId,
          type: "commented",
          isInternal: true,
          note: input.note,
        })
      }
      return { kind: "ok" as const, request: current }
    }

    const [updatedRequest] = await transaction
      .update(requests)
      .set({
        status: nextStatus,
        assigneeMembershipId: nextAssigneeMembershipId,
        updatedAt: new Date(),
      })
      .where(eq(requests.id, requestId))
      .returning()

    if (statusChanged) {
      await transaction.insert(requestActivities).values({
        condominiumId,
        requestId,
        actorUserId: userId,
        type: "status_changed",
        fromStatus: current.status,
        toStatus: nextStatus,
      })
    }

    if (assigneeChanged) {
      await transaction.insert(requestActivities).values({
        condominiumId,
        requestId,
        actorUserId: userId,
        type: "assignee_changed",
        isInternal: true,
        fromAssigneeMembershipId: current.assigneeMembershipId,
        toAssigneeMembershipId: nextAssigneeMembershipId,
      })
    }

    if (input.note) {
      await transaction.insert(requestActivities).values({
        condominiumId,
        requestId,
        actorUserId: userId,
        type: "commented",
        isInternal: true,
        note: input.note,
      })
    }

    return { kind: "ok" as const, request: updatedRequest }
  })
}
