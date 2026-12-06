import { and, eq, gt, inArray, isNull, lte, or } from "drizzle-orm"
import { randomUUID } from "node:crypto"
import type { Database } from "@server/db"
import { condominiumMemberships } from "@server/db/schema/condominiums"
import { condominiumUnits, unitMemberships } from "@server/db/schema/units"
import { getDatabase } from "@server/db"
import {
  mailingListMembers,
  mailingListVersions,
} from "@server/db/schema/messaging"
import { getMessagingAccess } from "./access"
import type {
  CreateMailingListInput,
  UpdateMailingListInput,
} from "./validation"

type ListMemberInput = CreateMailingListInput["members"][number]

export async function listMailingLists(condominiumId: string, userId: string) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return {
    kind: "ok" as const,
    lists: await getDatabase()
      .select({
        id: mailingListVersions.id,
        listKey: mailingListVersions.listKey,
        name: mailingListVersions.name,
        version: mailingListVersions.version,
        status: mailingListVersions.status,
        createdAt: mailingListVersions.createdAt,
      })
      .from(mailingListVersions)
      .where(
        and(
          eq(mailingListVersions.condominiumId, condominiumId),
          eq(mailingListVersions.isCurrent, true)
        )
      )
      .orderBy(mailingListVersions.createdAt),
  }
}

export async function createMailingList(
  condominiumId: string,
  userId: string,
  input: CreateMailingListInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const validation = await validateListMembers(condominiumId, input.members)
  if (validation.kind !== "ok") return validation

  const listKey = randomUUID()
  return getDatabase().transaction(async (transaction) => {
    const [list] = await transaction
      .insert(mailingListVersions)
      .values({
        listKey,
        condominiumId,
        name: input.name,
        version: 1,
        status: "active",
        isCurrent: true,
        createdByUserId: userId,
      })
      .returning()

    await transaction.insert(mailingListMembers).values(
      validation.members.map((member) => ({
        listVersionId: list.id,
        condominiumMembershipId: member.membershipId,
        unitMembershipId: member.unitMembershipId,
      }))
    )

    return { kind: "ok" as const, list }
  })
}

export async function updateMailingList(
  condominiumId: string,
  userId: string,
  input: UpdateMailingListInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    const current = await transaction
      .select()
      .from(mailingListVersions)
      .where(
        and(
          eq(mailingListVersions.condominiumId, condominiumId),
          eq(mailingListVersions.listKey, input.listKey),
          eq(mailingListVersions.isCurrent, true)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))

    if (!current) return { kind: "not-found" as const }
    if (current.version !== input.expectedVersion) {
      return { kind: "stale-version" as const }
    }
    if (current.status === "archived") return { kind: "archived" as const }

    const currentMembers =
      input.members ??
      (
        await transaction
          .select({
            membershipId: mailingListMembers.condominiumMembershipId,
            unitMembershipId: mailingListMembers.unitMembershipId,
          })
          .from(mailingListMembers)
          .where(eq(mailingListMembers.listVersionId, current.id))
      ).map((member) => ({
        membershipId: member.membershipId,
        unitMembershipId: member.unitMembershipId,
      }))

    const validation =
      input.members === undefined
        ? {
            kind: "ok" as const,
            members: currentMembers.map((member) => ({
              membershipId: member.membershipId,
              unitMembershipId: member.unitMembershipId ?? null,
            })),
          }
        : await validateListMembers(condominiumId, currentMembers, transaction)
    if (validation.kind !== "ok") return validation

    await transaction
      .update(mailingListVersions)
      .set({ isCurrent: false })
      .where(eq(mailingListVersions.id, current.id))

    const [newVersion] = await transaction
      .insert(mailingListVersions)
      .values({
        listKey: current.listKey,
        condominiumId,
        name: input.name ?? current.name,
        version: current.version + 1,
        status: input.status ?? current.status,
        isCurrent: true,
        createdByUserId: userId,
      })
      .returning()

    if (validation.members.length) {
      await transaction.insert(mailingListMembers).values(
        validation.members.map((member) => ({
          listVersionId: newVersion.id,
          condominiumMembershipId: member.membershipId,
          unitMembershipId: member.unitMembershipId,
        }))
      )
    }

    return { kind: "ok" as const, list: newVersion }
  })
}

async function validateListMembers(
  condominiumId: string,
  members: ListMemberInput[],
  database: Pick<Database, "select"> = getDatabase()
) {
  const uniqueKeys = new Set<string>()
  for (const member of members) {
    const key = `${member.membershipId}:${member.unitMembershipId ?? "none"}`
    if (uniqueKeys.has(key)) return { kind: "duplicate-member" as const }
    uniqueKeys.add(key)
  }

  const membershipIds = [
    ...new Set(members.map((member) => member.membershipId)),
  ]
  const residentRows = membershipIds.length
    ? await database
        .select({ id: condominiumMemberships.id })
        .from(condominiumMemberships)
        .where(
          and(
            eq(condominiumMemberships.condominiumId, condominiumId),
            eq(condominiumMemberships.role, "resident"),
            isNull(condominiumMemberships.revokedAt),
            inArray(condominiumMemberships.id, membershipIds)
          )
        )
    : []
  const residentIdSet = new Set(residentRows.map((row) => row.id))
  if (residentIdSet.size !== membershipIds.length) {
    return { kind: "inactive-resident" as const }
  }

  const unitMembershipIds = members.flatMap((member) =>
    member.unitMembershipId ? [member.unitMembershipId] : []
  )
  const unitRows = unitMembershipIds.length
    ? await database
        .select({
          id: unitMemberships.id,
          membershipId: unitMemberships.condominiumMembershipId,
        })
        .from(unitMemberships)
        .innerJoin(
          condominiumUnits,
          eq(unitMemberships.unitId, condominiumUnits.id)
        )
        .where(
          and(
            eq(condominiumUnits.condominiumId, condominiumId),
            isNull(unitMemberships.revokedAt),
            lte(unitMemberships.validFrom, new Date()),
            or(
              isNull(unitMemberships.validUntil),
              gt(unitMemberships.validUntil, new Date())
            ),
            inArray(unitMemberships.id, unitMembershipIds)
          )
        )
    : []
  const unitById = new Map(unitRows.map((row) => [row.id, row.membershipId]))

  for (const member of members) {
    if (
      member.unitMembershipId &&
      unitById.get(member.unitMembershipId) !== member.membershipId
    ) {
      return { kind: "invalid-unit-membership" as const }
    }
  }

  return {
    kind: "ok" as const,
    members: members.map((member) => ({
      membershipId: member.membershipId,
      unitMembershipId: member.unitMembershipId ?? null,
    })),
  }
}
