import { and, desc, eq, gt, inArray, isNull, lt, lte, or } from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import { user } from "@server/db/schema/auth"
import { condominiumMemberships } from "@server/db/schema/condominiums"
import { condominiumUnits, unitMemberships } from "@server/db/schema/units"
import { committeeMemberships, committees } from "@server/db/schema/committees"
import type {
  AddCommitteeMemberInput,
  CreateCommitteeInput,
  RevokeCommitteeMemberInput,
  UpdateCommitteeInput,
} from "./validation"

type ManagerAccess =
  { kind: "not-found" } | { kind: "forbidden" } | { kind: "ok"; userId: string }

export async function listCommittees(condominiumId: string, userId: string) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const items = await getDatabase()
    .select()
    .from(committees)
    .where(eq(committees.condominiumId, condominiumId))
    .orderBy(desc(committees.createdAt))

  return { kind: "ok" as const, committees: items }
}

export async function createCommittee(
  condominiumId: string,
  userId: string,
  input: CreateCommitteeInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const now = new Date()
  if (
    !input.members.some((member) =>
      isActiveAt(member.validFrom, member.validUntil, now)
    )
  ) {
    return { kind: "active-owner-required" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    const ids = input.members.map((member) => member.unitMembershipId)
    const ownerLinks = await transaction
      .select({ id: unitMemberships.id })
      .from(unitMemberships)
      .innerJoin(
        condominiumUnits,
        and(
          eq(unitMemberships.unitId, condominiumUnits.id),
          eq(condominiumUnits.condominiumId, condominiumId),
          eq(condominiumUnits.status, "active")
        )
      )
      .innerJoin(
        condominiumMemberships,
        and(
          eq(
            unitMemberships.condominiumMembershipId,
            condominiumMemberships.id
          ),
          eq(condominiumMemberships.condominiumId, condominiumId),
          isNull(condominiumMemberships.revokedAt)
        )
      )
      .where(
        and(
          inArray(unitMemberships.id, ids),
          eq(unitMemberships.role, "owner"),
          isNull(unitMemberships.revokedAt),
          lte(unitMemberships.validFrom, now),
          or(
            isNull(unitMemberships.validUntil),
            gt(unitMemberships.validUntil, now)
          )
        )
      )

    if (ownerLinks.length !== ids.length) {
      return { kind: "owner-membership-not-found" as const }
    }

    const [committee] = await transaction
      .insert(committees)
      .values({
        condominiumId,
        name: input.name,
        administrativeReports: input.administrativeReports,
        financialReports: input.financialReports,
        status: "active",
        createdByUserId: userId,
      })
      .returning()

    await transaction.insert(committeeMemberships).values(
      input.members.map((member) => ({
        condominiumId,
        committeeId: committee.id,
        unitMembershipId: member.unitMembershipId,
        validFrom: member.validFrom ? new Date(member.validFrom) : now,
        validUntil: member.validUntil ? new Date(member.validUntil) : null,
        grantedByUserId: userId,
      }))
    )

    return { kind: "ok" as const, committee }
  })
}

export async function getCommittee(
  condominiumId: string,
  committeeId: string,
  userId: string
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const committee = await getDatabase()
    .select()
    .from(committees)
    .where(
      and(
        eq(committees.id, committeeId),
        eq(committees.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!committee) return { kind: "not-found" as const }
  return { kind: "ok" as const, committee }
}

export async function updateCommittee(
  condominiumId: string,
  committeeId: string,
  userId: string,
  input: UpdateCommitteeInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    const current = await transaction
      .select()
      .from(committees)
      .where(
        and(
          eq(committees.id, committeeId),
          eq(committees.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!current) return { kind: "not-found" as const }

    const nextStatus = input.status ?? current.status
    const nextAdministrativeReports =
      input.administrativeReports ?? current.administrativeReports
    const nextFinancialReports =
      input.financialReports ?? current.financialReports

    if (
      nextStatus === "active" &&
      !nextAdministrativeReports &&
      !nextFinancialReports
    ) {
      return { kind: "report-permission-required" as const }
    }

    if (nextStatus === "active" && current.status !== "active") {
      const hasActiveOwner = await hasActiveOwnerMembership(
        transaction,
        condominiumId,
        committeeId,
        new Date()
      )
      if (!hasActiveOwner) return { kind: "active-owner-required" as const }
    }

    const [committee] = await transaction
      .update(committees)
      .set({
        name: input.name ?? current.name,
        administrativeReports: nextAdministrativeReports,
        financialReports: nextFinancialReports,
        status: nextStatus,
        archivedAt: nextStatus === "archived" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(committees.id, committeeId),
          eq(committees.condominiumId, condominiumId)
        )
      )
      .returning()

    return { kind: "ok" as const, committee }
  })
}

export async function listCommitteeMembers(
  condominiumId: string,
  committeeId: string,
  userId: string
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const committee = await getDatabase()
    .select({ id: committees.id })
    .from(committees)
    .where(
      and(
        eq(committees.id, committeeId),
        eq(committees.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!committee) return { kind: "not-found" as const }

  const members = await getDatabase()
    .select({
      id: committeeMemberships.id,
      unitMembershipId: committeeMemberships.unitMembershipId,
      userId: condominiumMemberships.userId,
      name: user.name,
      email: user.email,
      unitBuilding: condominiumUnits.building,
      unitNumber: condominiumUnits.number,
      validFrom: committeeMemberships.validFrom,
      validUntil: committeeMemberships.validUntil,
      unitValidFrom: unitMemberships.validFrom,
      unitValidUntil: unitMemberships.validUntil,
      unitRevokedAt: unitMemberships.revokedAt,
      grantedByUserId: committeeMemberships.grantedByUserId,
      revokedAt: committeeMemberships.revokedAt,
      revokedByUserId: committeeMemberships.revokedByUserId,
      createdAt: committeeMemberships.createdAt,
    })
    .from(committeeMemberships)
    .innerJoin(
      unitMemberships,
      eq(committeeMemberships.unitMembershipId, unitMemberships.id)
    )
    .innerJoin(
      condominiumUnits,
      and(
        eq(unitMemberships.unitId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId),
        eq(condominiumUnits.status, "active")
      )
    )
    .innerJoin(
      condominiumMemberships,
      and(
        eq(unitMemberships.condominiumMembershipId, condominiumMemberships.id),
        eq(condominiumMemberships.condominiumId, condominiumId)
      )
    )
    .innerJoin(user, eq(condominiumMemberships.userId, user.id))
    .where(
      and(
        eq(committeeMemberships.condominiumId, condominiumId),
        eq(committeeMemberships.committeeId, committeeId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .orderBy(desc(committeeMemberships.createdAt))

  return { kind: "ok" as const, members }
}

export async function addCommitteeMember(
  condominiumId: string,
  committeeId: string,
  userId: string,
  input: AddCommitteeMemberInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const validFrom = input.validFrom ? new Date(input.validFrom) : new Date()
  const validUntil = input.validUntil ? new Date(input.validUntil) : null

  return getDatabase().transaction(async (transaction) => {
    const committee = await transaction
      .select({ id: committees.id, status: committees.status })
      .from(committees)
      .where(
        and(
          eq(committees.id, committeeId),
          eq(committees.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!committee) return { kind: "not-found" as const }
    if (committee.status !== "active") return { kind: "archived" as const }

    const ownerLink = await findActiveUnitOwnerMembership(
      transaction,
      condominiumId,
      input.unitMembershipId
    )
    if (!ownerLink) return { kind: "owner-membership-not-found" as const }

    const conflict = await findOverlappingCommitteeMember(
      transaction,
      condominiumId,
      committeeId,
      input.unitMembershipId,
      validFrom,
      validUntil
    )
    if (conflict) return { kind: "membership-overlap" as const }

    const membership = await transaction
      .insert(committeeMemberships)
      .values({
        condominiumId,
        committeeId,
        unitMembershipId: input.unitMembershipId,
        validFrom,
        validUntil,
        grantedByUserId: userId,
      })
      .returning()

    return { kind: "ok" as const, membership }
  })
}

export async function revokeCommitteeMember(
  condominiumId: string,
  committeeId: string,
  userId: string,
  input: RevokeCommitteeMemberInput
) {
  const access = await getManagerAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    const membership = await transaction
      .select({
        id: committeeMemberships.id,
        revokedAt: committeeMemberships.revokedAt,
      })
      .from(committeeMemberships)
      .innerJoin(
        committees,
        and(
          eq(committeeMemberships.committeeId, committees.id),
          eq(committees.condominiumId, condominiumId)
        )
      )
      .where(
        and(
          eq(committeeMemberships.id, input.membershipId),
          eq(committeeMemberships.condominiumId, condominiumId),
          eq(committeeMemberships.committeeId, committeeId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!membership) return { kind: "not-found" as const }
    if (membership.revokedAt) return { kind: "already-revoked" as const }

    const [revokedMembership] = await transaction
      .update(committeeMemberships)
      .set({ revokedAt: new Date(), revokedByUserId: userId })
      .where(
        and(
          eq(committeeMemberships.id, input.membershipId),
          eq(committeeMemberships.condominiumId, condominiumId),
          eq(committeeMemberships.committeeId, committeeId)
        )
      )
      .returning()

    return { kind: "ok" as const, membership: revokedMembership }
  })
}

export async function getEffectiveCommitteeReportAccess(
  condominiumId: string,
  userId: string,
  now = new Date()
) {
  const activeRows = await getDatabase()
    .select({
      committeeId: committees.id,
      administrativeReports: committees.administrativeReports,
      financialReports: committees.financialReports,
    })
    .from(committeeMemberships)
    .innerJoin(
      committees,
      and(
        eq(committeeMemberships.committeeId, committees.id),
        eq(committees.condominiumId, condominiumId),
        eq(committees.status, "active")
      )
    )
    .innerJoin(
      unitMemberships,
      and(
        eq(committeeMemberships.unitMembershipId, unitMemberships.id),
        eq(unitMemberships.role, "owner"),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, now),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, now)
        )
      )
    )
    .innerJoin(
      condominiumUnits,
      and(
        eq(unitMemberships.unitId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId),
        eq(condominiumUnits.status, "active")
      )
    )
    .innerJoin(
      condominiumMemberships,
      and(
        eq(unitMemberships.condominiumMembershipId, condominiumMemberships.id),
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(condominiumMemberships.userId, userId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .where(
      and(
        eq(committeeMemberships.condominiumId, condominiumId),
        isNull(committeeMemberships.revokedAt),
        lte(committeeMemberships.validFrom, now),
        or(
          isNull(committeeMemberships.validUntil),
          gt(committeeMemberships.validUntil, now)
        ),
        or(
          eq(committees.administrativeReports, true),
          eq(committees.financialReports, true)
        )
      )
    )

  return {
    administrativeReports: activeRows.some((row) => row.administrativeReports),
    financialReports: activeRows.some((row) => row.financialReports),
    committeeIds: [...new Set(activeRows.map((row) => row.committeeId))],
  }
}

async function getManagerAccess(
  condominiumId: string,
  userId: string
): Promise<ManagerAccess> {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" }
  if (membership.role !== "owner" && membership.role !== "manager") {
    return { kind: "forbidden" }
  }
  return { kind: "ok", userId }
}

async function findActiveUnitOwnerMembership(
  database: Pick<ReturnType<typeof getDatabase>, "select">,
  condominiumId: string,
  unitMembershipId: string
) {
  const now = new Date()
  const ownerLink = await database
    .select({ id: unitMemberships.id })
    .from(unitMemberships)
    .innerJoin(
      condominiumUnits,
      and(
        eq(unitMemberships.unitId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId),
        eq(condominiumUnits.status, "active")
      )
    )
    .innerJoin(
      condominiumMemberships,
      and(
        eq(unitMemberships.condominiumMembershipId, condominiumMemberships.id),
        eq(condominiumMemberships.condominiumId, condominiumId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .where(
      and(
        eq(unitMemberships.id, unitMembershipId),
        eq(unitMemberships.role, "owner"),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, now),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, now)
        )
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  return ownerLink
}

async function findOverlappingCommitteeMember(
  database: Pick<ReturnType<typeof getDatabase>, "select">,
  condominiumId: string,
  committeeId: string,
  unitMembershipId: string,
  validFrom: Date,
  validUntil: Date | null
) {
  const conditions = [
    eq(committeeMemberships.condominiumId, condominiumId),
    eq(committeeMemberships.committeeId, committeeId),
    eq(committeeMemberships.unitMembershipId, unitMembershipId),
    isNull(committeeMemberships.revokedAt),
    or(
      isNull(committeeMemberships.validUntil),
      gt(committeeMemberships.validUntil, validFrom)
    ),
  ]
  if (validUntil) {
    conditions.push(lt(committeeMemberships.validFrom, validUntil))
  }

  const existing = await database
    .select({ id: committeeMemberships.id })
    .from(committeeMemberships)
    .where(and(...conditions))
    .limit(1)
    .then((rows) => rows.at(0))
  return existing
}

async function hasActiveOwnerMembership(
  database: Pick<ReturnType<typeof getDatabase>, "select">,
  condominiumId: string,
  committeeId: string,
  now: Date
) {
  const [membership] = await database
    .select({ id: committeeMemberships.id })
    .from(committeeMemberships)
    .innerJoin(
      committees,
      and(
        eq(committeeMemberships.committeeId, committees.id),
        eq(committees.condominiumId, condominiumId)
      )
    )
    .innerJoin(
      unitMemberships,
      and(
        eq(committeeMemberships.unitMembershipId, unitMemberships.id),
        eq(unitMemberships.role, "owner"),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, now),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, now)
        )
      )
    )
    .innerJoin(
      condominiumUnits,
      and(
        eq(unitMemberships.unitId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId),
        eq(condominiumUnits.status, "active")
      )
    )
    .innerJoin(
      condominiumMemberships,
      and(
        eq(unitMemberships.condominiumMembershipId, condominiumMemberships.id),
        eq(condominiumMemberships.condominiumId, condominiumId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .where(
      and(
        eq(committeeMemberships.condominiumId, condominiumId),
        eq(committeeMemberships.committeeId, committeeId),
        isNull(committeeMemberships.revokedAt),
        eq(unitMemberships.role, "owner"),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, now),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, now)
        ),
        lte(committeeMemberships.validFrom, now),
        or(
          isNull(committeeMemberships.validUntil),
          gt(committeeMemberships.validUntil, now)
        )
      )
    )
    .limit(1)
  return Boolean(membership)
}

function isActiveAt(
  validFrom: string | undefined,
  validUntil: string | undefined,
  now: Date
) {
  return (
    new Date(validFrom ?? now).getTime() <= now.getTime() &&
    (validUntil === undefined || new Date(validUntil).getTime() > now.getTime())
  )
}
