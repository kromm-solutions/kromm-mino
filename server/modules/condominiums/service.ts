import { and, count, desc, eq, isNull, sql } from "drizzle-orm"
import { getDatabase } from "@server/db"
import {
  condominiumMemberships,
  condominiums,
  requestCategories,
  user,
} from "@server/db/schema"
import { canManageCondominium, getCondominiumMembership } from "./access"
import {
  getCondominiumSeatSummary,
  getDefaultPlan,
} from "@server/modules/plans/service"
import type {
  AddCondominiumMemberInput,
  CreateCondominiumInput,
  UpdateCondominiumInput,
  UpdateCondominiumMemberRoleInput,
} from "./validation"

export async function listCondominiumsForUser(userId: string) {
  return getDatabase()
    .select({
      id: condominiums.id,
      name: condominiums.name,
      role: condominiumMemberships.role,
      createdAt: condominiums.createdAt,
    })
    .from(condominiumMemberships)
    .innerJoin(
      condominiums,
      eq(condominiumMemberships.condominiumId, condominiums.id)
    )
    .where(
      and(
        eq(condominiumMemberships.userId, userId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .orderBy(desc(condominiums.createdAt))
}

export async function createCondominiumForUser(
  userId: string,
  input: CreateCondominiumInput
) {
  return getDatabase().transaction(async (transaction) => {
    const defaultPlan = await getDefaultPlan(transaction)
    const [condominium] = await transaction
      .insert(condominiums)
      .values({ name: input.name, planId: defaultPlan?.id ?? null })
      .returning()

    await transaction.insert(condominiumMemberships).values({
      condominiumId: condominium.id,
      userId,
      role: "owner",
    })

    await transaction.insert(requestCategories).values([
      {
        condominiumId: condominium.id,
        name: "Mantenimiento",
        group: "administration",
      },
      { condominiumId: condominium.id, name: "Seguridad", group: "security" },
      { condominiumId: condominium.id, name: "Finanzas", group: "finance" },
      {
        condominiumId: condominium.id,
        name: "Áreas comunes",
        group: "administration",
      },
      { condominiumId: condominium.id, name: "Otros", group: "all" },
    ])

    return { ...condominium, role: "owner" as const }
  })
}

export async function updateCondominium(
  condominiumId: string,
  actorUserId: string,
  input: UpdateCondominiumInput
) {
  const membership = await getCondominiumMembership(condominiumId, actorUserId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const [condominium] = await getDatabase()
    .update(condominiums)
    .set({ name: input.name, updatedAt: new Date() })
    .where(eq(condominiums.id, condominiumId))
    .returning({ id: condominiums.id, name: condominiums.name })

  return {
    kind: "success" as const,
    condominium: { ...condominium, role: membership.role },
  }
}

export async function listCondominiumMembers(
  condominiumId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const [members, seats] = await Promise.all([
    db
      .select({
        id: condominiumMemberships.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        role: condominiumMemberships.role,
        joinedAt: condominiumMemberships.createdAt,
      })
      .from(condominiumMemberships)
      .innerJoin(user, eq(condominiumMemberships.userId, user.id))
      .where(
        and(
          eq(condominiumMemberships.condominiumId, condominiumId),
          isNull(condominiumMemberships.revokedAt)
        )
      )
      .orderBy(desc(condominiumMemberships.createdAt)),
    getCondominiumSeatSummary(db, condominiumId),
  ])

  return { kind: "ok" as const, members, seats }
}

export async function addCondominiumMember(
  condominiumId: string,
  actorUserId: string,
  input: AddCondominiumMemberInput
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }
  if (
    actor.role === "manager" &&
    (input.role === "owner" || input.role === "manager")
  ) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const targetUser = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1)
    .then((rows) => rows.at(0))
  if (!targetUser) return { kind: "user-not-found" as const }

  return db.transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${condominiumId}, 0))`
    )

    const existingMembership = await transaction
      .select({ id: condominiumMemberships.id })
      .from(condominiumMemberships)
      .where(
        and(
          eq(condominiumMemberships.condominiumId, condominiumId),
          eq(condominiumMemberships.userId, targetUser.id),
          isNull(condominiumMemberships.revokedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))

    if (existingMembership) return { kind: "already-member" as const }

    const seats = await getCondominiumSeatSummary(transaction, condominiumId)
    if (seats?.isAtLimit) {
      return { kind: "seat-limit-reached" as const, seats }
    }

    const membership = await transaction
      .insert(condominiumMemberships)
      .values({
        condominiumId,
        userId: targetUser.id,
        role: input.role,
      })
      .onConflictDoNothing()
      .returning({ id: condominiumMemberships.id })
      .then((rows) => rows.at(0))

    if (!membership) return { kind: "already-member" as const }
    return { kind: "ok" as const, membership }
  })
}

export async function revokeCondominiumMember(
  condominiumId: string,
  membershipId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${condominiumId}, 0))`
    )

    const target = await transaction
      .select({ role: condominiumMemberships.role })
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
    if (!target) return { kind: "not-found" as const }

    if (
      actor.role === "manager" &&
      (target.role === "owner" || target.role === "manager")
    ) {
      return { kind: "forbidden" as const }
    }

    if (target.role === "owner") {
      const [ownerCount] = await transaction
        .select({ count: count() })
        .from(condominiumMemberships)
        .where(
          and(
            eq(condominiumMemberships.condominiumId, condominiumId),
            eq(condominiumMemberships.role, "owner"),
            isNull(condominiumMemberships.revokedAt)
          )
        )
      if (ownerCount.count < 2) return { kind: "last-owner" as const }
    }

    await transaction
      .update(condominiumMemberships)
      .set({ revokedAt: new Date(), revokedByUserId: actorUserId })
      .where(eq(condominiumMemberships.id, membershipId))

    return { kind: "ok" as const }
  })
}

export async function updateCondominiumMemberRole(
  condominiumId: string,
  membershipId: string,
  actorUserId: string,
  input: UpdateCondominiumMemberRoleInput
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (!canManageCondominium(actor.role)) {
    return { kind: "forbidden" as const }
  }
  if (
    actor.role === "manager" &&
    (input.role === "owner" || input.role === "manager")
  ) {
    return { kind: "forbidden" as const }
  }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${condominiumId}, 0))`
    )

    const target = await transaction
      .select({
        id: condominiumMemberships.id,
        userId: condominiumMemberships.userId,
        role: condominiumMemberships.role,
      })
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

    if (!target) return { kind: "not-found" as const }
    if (target.userId === actorUserId) {
      return { kind: "forbidden" as const }
    }
    if (
      actor.role === "manager" &&
      (target.role === "owner" || target.role === "manager")
    ) {
      return { kind: "forbidden" as const }
    }

    if (target.role === "owner" && input.role !== "owner") {
      const [ownerCount] = await transaction
        .select({ count: count() })
        .from(condominiumMemberships)
        .where(
          and(
            eq(condominiumMemberships.condominiumId, condominiumId),
            eq(condominiumMemberships.role, "owner"),
            isNull(condominiumMemberships.revokedAt)
          )
        )
      if (ownerCount.count < 2) return { kind: "last-owner" as const }
    }

    const [updated] = await transaction
      .update(condominiumMemberships)
      .set({ role: input.role })
      .where(eq(condominiumMemberships.id, membershipId))
      .returning({
        id: condominiumMemberships.id,
        role: condominiumMemberships.role,
      })

    return { kind: "ok" as const, membership: updated }
  })
}
