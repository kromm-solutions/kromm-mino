import { desc, eq } from "drizzle-orm"
import { getDatabase } from "@/server/db"
import { condominiumMemberships, condominiums, user } from "@/server/db/schema"
import { getCondominiumMembership } from "./access"
import type {
  AddCondominiumMemberInput,
  CreateCondominiumInput,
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
    .where(eq(condominiumMemberships.userId, userId))
    .orderBy(desc(condominiums.createdAt))
}

export async function createCondominiumForUser(
  userId: string,
  input: CreateCondominiumInput
) {
  return getDatabase().transaction(async (transaction) => {
    const [condominium] = await transaction
      .insert(condominiums)
      .values({ name: input.name })
      .returning()

    await transaction.insert(condominiumMemberships).values({
      condominiumId: condominium.id,
      userId,
      role: "owner",
    })

    return { ...condominium, role: "owner" as const }
  })
}

export async function listCondominiumMembers(
  condominiumId: string,
  actorUserId: string
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (actor.role === "resident") return { kind: "forbidden" as const }

  const members = await getDatabase()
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
    .where(eq(condominiumMemberships.condominiumId, condominiumId))
    .orderBy(desc(condominiumMemberships.createdAt))

  return { kind: "ok" as const, members }
}

export async function addCondominiumMember(
  condominiumId: string,
  actorUserId: string,
  input: AddCondominiumMemberInput
) {
  const actor = await getCondominiumMembership(condominiumId, actorUserId)
  if (!actor) return { kind: "not-found" as const }
  if (actor.role === "resident") return { kind: "forbidden" as const }
  if (actor.role === "manager" && input.role !== "resident") {
    return { kind: "forbidden" as const }
  }

  const [targetUser] = await getDatabase()
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1)
  if (!targetUser) return { kind: "user-not-found" as const }

  const [membership] = await getDatabase()
    .insert(condominiumMemberships)
    .values({
      condominiumId,
      userId: targetUser.id,
      role: input.role,
    })
    .onConflictDoNothing()
    .returning({ id: condominiumMemberships.id })

  if (!membership) return { kind: "already-member" as const }
  return { kind: "ok" as const, membership }
}
