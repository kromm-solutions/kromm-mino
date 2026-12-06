import { and, desc, eq, gt, isNull, lte, lt, ne, or, sql } from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import {
  condominiumUnits,
  parkingAssignments,
  parkingAuditEvents,
  parkingBuildings,
  parkingSpaces,
} from "@server/db/schema"
import type {
  CreateParkingAssignmentInput,
  CreateParkingBuildingInput,
  CreateParkingSpaceInput,
  UpdateParkingSpaceStatusInput,
} from "./validation"

export async function listParkingBuildings(
  condominiumId: string,
  userId: string
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const buildings = await getDatabase()
    .select()
    .from(parkingBuildings)
    .where(eq(parkingBuildings.condominiumId, condominiumId))
    .orderBy(parkingBuildings.name)

  return { kind: "ok" as const, buildings }
}

export async function createParkingBuilding(
  condominiumId: string,
  userId: string,
  input: CreateParkingBuildingInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    const building = await transaction
      .insert(parkingBuildings)
      .values({ condominiumId, name: input.name })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))

    if (!building) return { kind: "duplicate" as const }

    await transaction.insert(parkingAuditEvents).values({
      condominiumId,
      actorUserId: userId,
      action: "building_created",
      details: { buildingId: building.id, name: building.name },
    })

    return { kind: "ok" as const, building }
  })
}

export async function listBuildingSpaces(
  condominiumId: string,
  buildingId: string,
  userId: string
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const building = await getDatabase()
    .select({ id: parkingBuildings.id })
    .from(parkingBuildings)
    .where(
      and(
        eq(parkingBuildings.id, buildingId),
        eq(parkingBuildings.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!building) return { kind: "not-found" as const }

  const spaces = await getDatabase()
    .select()
    .from(parkingSpaces)
    .where(
      and(
        eq(parkingSpaces.condominiumId, condominiumId),
        eq(parkingSpaces.buildingId, buildingId)
      )
    )
    .orderBy(parkingSpaces.code)

  return { kind: "ok" as const, spaces }
}

export async function createParkingSpace(
  condominiumId: string,
  buildingId: string,
  userId: string,
  input: CreateParkingSpaceInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const building = await getDatabase()
    .select({ id: parkingBuildings.id })
    .from(parkingBuildings)
    .where(
      and(
        eq(parkingBuildings.id, buildingId),
        eq(parkingBuildings.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!building) return { kind: "not-found" as const }

  return getDatabase().transaction(async (transaction) => {
    const space = await transaction
      .insert(parkingSpaces)
      .values({ condominiumId, buildingId, code: input.code })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))

    if (!space) return { kind: "duplicate" as const }

    await transaction.insert(parkingAuditEvents).values({
      condominiumId,
      parkingSpaceId: space.id,
      actorUserId: userId,
      action: "space_created",
      details: { buildingId, code: space.code, status: space.status },
    })

    return { kind: "ok" as const, space }
  })
}

export async function listParkingDirectory(
  condominiumId: string,
  userId: string
) {
  const access = await getDirectoryAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const now = new Date()
  const spaces = await getDatabase()
    .select({
      id: parkingSpaces.id,
      buildingId: parkingBuildings.id,
      building: parkingBuildings.name,
      code: parkingSpaces.code,
      status: parkingSpaces.status,
      filialId: parkingAssignments.filialId,
      filialBuilding: condominiumUnits.building,
      filialNumber: condominiumUnits.number,
    })
    .from(parkingSpaces)
    .innerJoin(
      parkingBuildings,
      eq(parkingSpaces.buildingId, parkingBuildings.id)
    )
    .leftJoin(
      parkingAssignments,
      and(
        eq(parkingAssignments.parkingSpaceId, parkingSpaces.id),
        eq(parkingAssignments.condominiumId, condominiumId),
        lte(parkingAssignments.startsAt, now),
        or(
          isNull(parkingAssignments.endsAt),
          gt(parkingAssignments.endsAt, now)
        )
      )
    )
    .leftJoin(
      condominiumUnits,
      and(
        eq(parkingAssignments.filialId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId)
      )
    )
    .where(eq(parkingSpaces.condominiumId, condominiumId))
    .orderBy(parkingBuildings.name, parkingSpaces.code)

  return { kind: "ok" as const, spaces }
}

export async function updateParkingSpaceStatus(
  condominiumId: string,
  spaceId: string,
  userId: string,
  input: UpdateParkingSpaceStatusInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${spaceId}, 0))`
    )

    const space = await transaction
      .select()
      .from(parkingSpaces)
      .where(
        and(
          eq(parkingSpaces.id, spaceId),
          eq(parkingSpaces.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!space) return { kind: "not-found" as const }
    if (space.status === input.status) return { kind: "ok" as const, space }

    const updatedSpace = await transaction
      .update(parkingSpaces)
      .set({ status: input.status, updatedAt: new Date() })
      .where(
        and(
          eq(parkingSpaces.id, spaceId),
          eq(parkingSpaces.condominiumId, condominiumId)
        )
      )
      .returning()
      .then((rows) => rows.at(0))
    if (!updatedSpace) return { kind: "not-found" as const }

    await transaction.insert(parkingAuditEvents).values({
      condominiumId,
      parkingSpaceId: spaceId,
      actorUserId: userId,
      action: "space_status_changed",
      details: { from: space.status, to: input.status },
    })

    return { kind: "ok" as const, space: updatedSpace }
  })
}

export async function listParkingAssignments(
  condominiumId: string,
  spaceId: string,
  userId: string
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const space = await getDatabase()
    .select({ id: parkingSpaces.id })
    .from(parkingSpaces)
    .where(
      and(
        eq(parkingSpaces.id, spaceId),
        eq(parkingSpaces.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!space) return { kind: "not-found" as const }

  const assignments = await getDatabase()
    .select({
      id: parkingAssignments.id,
      filialId: parkingAssignments.filialId,
      filialBuilding: condominiumUnits.building,
      filialNumber: condominiumUnits.number,
      startsAt: parkingAssignments.startsAt,
      endsAt: parkingAssignments.endsAt,
      assignedByUserId: parkingAssignments.assignedByUserId,
      endedByUserId: parkingAssignments.endedByUserId,
      createdAt: parkingAssignments.createdAt,
    })
    .from(parkingAssignments)
    .innerJoin(
      condominiumUnits,
      and(
        eq(parkingAssignments.filialId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId)
      )
    )
    .where(
      and(
        eq(parkingAssignments.condominiumId, condominiumId),
        eq(parkingAssignments.parkingSpaceId, spaceId)
      )
    )
    .orderBy(desc(parkingAssignments.startsAt))

  return { kind: "ok" as const, assignments }
}

export async function createParkingAssignment(
  condominiumId: string,
  spaceId: string,
  userId: string,
  input: CreateParkingAssignmentInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const startsAt = new Date(input.startsAt)
  const endsAt = input.endsAt ? new Date(input.endsAt) : null
  if (
    Number.isNaN(startsAt.getTime()) ||
    (endsAt && Number.isNaN(endsAt.getTime())) ||
    (endsAt && endsAt.getTime() <= startsAt.getTime())
  ) {
    return { kind: "invalid-period" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${spaceId}, 0))`
    )

    const space = await transaction
      .select()
      .from(parkingSpaces)
      .where(
        and(
          eq(parkingSpaces.id, spaceId),
          eq(parkingSpaces.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!space) return { kind: "not-found" as const }
    if (space.status !== "operational") {
      return { kind: "out-of-service" as const }
    }

    const filial = await transaction
      .select({ id: condominiumUnits.id })
      .from(condominiumUnits)
      .where(
        and(
          eq(condominiumUnits.id, input.filialId),
          eq(condominiumUnits.condominiumId, condominiumId),
          eq(condominiumUnits.status, "active")
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!filial) return { kind: "filial-not-found" as const }

    const currentCondition = and(
      eq(parkingAssignments.condominiumId, condominiumId),
      eq(parkingAssignments.parkingSpaceId, spaceId),
      lt(parkingAssignments.startsAt, startsAt),
      or(
        isNull(parkingAssignments.endsAt),
        gt(parkingAssignments.endsAt, startsAt)
      )
    )

    const currentAssignment = await transaction
      .select()
      .from(parkingAssignments)
      .where(currentCondition)
      .orderBy(desc(parkingAssignments.startsAt))
      .limit(1)
      .then((rows) => rows.at(0))

    const overlapConditions = [
      eq(parkingAssignments.condominiumId, condominiumId),
      eq(parkingAssignments.parkingSpaceId, spaceId),
      or(
        isNull(parkingAssignments.endsAt),
        gt(parkingAssignments.endsAt, startsAt)
      ),
    ]
    if (endsAt) overlapConditions.push(lt(parkingAssignments.startsAt, endsAt))
    if (currentAssignment) {
      overlapConditions.push(ne(parkingAssignments.id, currentAssignment.id))
    }

    const conflictingAssignment = await transaction
      .select({ id: parkingAssignments.id })
      .from(parkingAssignments)
      .where(and(...overlapConditions))
      .limit(1)
      .then((rows) => rows.at(0))
    if (conflictingAssignment) return { kind: "conflict" as const }

    if (currentAssignment) {
      await transaction
        .update(parkingAssignments)
        .set({ endsAt: startsAt, endedByUserId: userId })
        .where(eq(parkingAssignments.id, currentAssignment.id))

      await transaction.insert(parkingAuditEvents).values({
        condominiumId,
        parkingSpaceId: spaceId,
        actorUserId: userId,
        action: "assignment_ended",
        details: {
          assignmentId: currentAssignment.id,
          filialId: currentAssignment.filialId,
          endedAt: startsAt.toISOString(),
        },
      })
    }

    const [assignment] = await transaction
      .insert(parkingAssignments)
      .values({
        condominiumId,
        parkingSpaceId: spaceId,
        filialId: input.filialId,
        startsAt,
        endsAt,
        assignedByUserId: userId,
      })
      .returning()

    await transaction.insert(parkingAuditEvents).values({
      condominiumId,
      parkingSpaceId: spaceId,
      actorUserId: userId,
      action: "assignment_created",
      details: {
        assignmentId: assignment.id,
        filialId: input.filialId,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt?.toISOString() ?? null,
      },
    })

    return { kind: "ok" as const, assignment }
  })
}

async function getManagerAccess(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role !== "owner" && membership.role !== "manager") {
    return { kind: "forbidden" as const }
  }
  return { kind: "ok" as const, membership }
}

async function getDirectoryAccess(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (
    membership.role !== "owner" &&
    membership.role !== "manager" &&
    membership.role !== "security"
  ) {
    return { kind: "forbidden" as const }
  }
  return { kind: "ok" as const, membership }
}
