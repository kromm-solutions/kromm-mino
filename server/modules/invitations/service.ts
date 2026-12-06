import { createHash, randomBytes } from "node:crypto"
import { env } from "node:process"
import { and, desc, eq, inArray, isNull, lte, sql } from "drizzle-orm"
import { getDatabase } from "@server/db"
import {
  condominiumInvitationEvents,
  condominiumInvitations,
  condominiumMailSettings,
  condominiumMemberships,
  condominiums,
  user,
} from "@server/db/schema"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { createMailProviderAdapter } from "@server/modules/messaging/provider"
import { getCondominiumSeatSummary } from "@server/modules/plans/service"
import type { CondominiumRole } from "@server/modules/condominiums/access"
import type { CreateInvitationInput } from "./validation"

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const ACTIVE_INVITATION_STATUSES = [
  "pending",
  "provider_unconfigured",
  "delivery_failed",
  "delivery_uncertain",
] as const
const ACCEPTABLE_INVITATION_STATUSES = [
  "pending",
  "delivery_uncertain",
] as const

type InvitationActor = {
  userId: string
  role: CondominiumRole
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

function canInviteRole(actorRole: CondominiumRole, role: CondominiumRole) {
  if (actorRole === "owner") return true
  return actorRole === "manager" && role !== "owner" && role !== "manager"
}

async function getInvitationActor(
  condominiumId: string,
  actorUserId: string
): Promise<InvitationActor | { kind: "not-found" } | { kind: "forbidden" }> {
  const membership = await getCondominiumMembership(condominiumId, actorUserId)
  if (!membership) return { kind: "not-found" }
  if (membership.role !== "owner" && membership.role !== "manager") {
    return { kind: "forbidden" }
  }
  return { userId: actorUserId, role: membership.role }
}

function invitationLink(token: string) {
  const baseUrl = env.BETTER_AUTH_URL ?? "http://localhost:3000"
  const link = new URL("/invitaciones/aceptar", baseUrl)
  link.hash = token
  return link.toString()
}

async function updateDeliveryState(input: {
  invitationId: string
  actorUserId: string
  status:
    | "pending"
    | "provider_unconfigured"
    | "delivery_failed"
    | "delivery_uncertain"
  errorCode?: string
  sentAt?: Date
}) {
  const db = getDatabase()
  const eventType =
    input.status === "pending"
      ? "sent"
      : input.status === "provider_unconfigured"
        ? "provider_unconfigured"
        : input.status

  await db.transaction(async (transaction) => {
    await transaction
      .update(condominiumInvitations)
      .set({
        status: input.status,
        deliveryErrorCode: input.errorCode ?? null,
        lastSentAt: input.sentAt ?? null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(condominiumInvitations.id, input.invitationId),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES)
        )
      )

    await transaction.insert(condominiumInvitationEvents).values({
      invitationId: input.invitationId,
      actorUserId: input.actorUserId,
      type: eventType,
      errorCode: input.errorCode ?? null,
    })
  })
}

async function deliverInvitation(input: {
  invitation: typeof condominiumInvitations.$inferSelect
  actorUserId: string
  condominiumName: string
  token: string
}) {
  const configuration = await getDatabase()
    .select({
      provider: condominiumMailSettings.provider,
      fromName: condominiumMailSettings.fromName,
      fromEmail: condominiumMailSettings.fromEmail,
      host: condominiumMailSettings.host,
      port: condominiumMailSettings.port,
      encryption: condominiumMailSettings.encryption,
      username: condominiumMailSettings.username,
      credentialReference: condominiumMailSettings.credentialReference,
    })
    .from(condominiumMailSettings)
    .where(
      eq(condominiumMailSettings.condominiumId, input.invitation.condominiumId)
    )
    .limit(1)
    .then((rows) => rows.at(0) ?? null)

  const provider = createMailProviderAdapter(configuration)
  if (!configuration || !provider.configured) {
    await updateDeliveryState({
      invitationId: input.invitation.id,
      actorUserId: input.actorUserId,
      status: "provider_unconfigured",
      errorCode: "provider_unconfigured",
    })
    return getInvitation(input.invitation.id)
  }

  const link = invitationLink(input.token)
  const result = await provider.send(configuration, {
    idempotencyKey: `invitation:${input.invitation.id}:${input.invitation.tokenHash}`,
    to: input.invitation.email,
    subject: `Invitación a ${input.condominiumName}`,
    body: [
      `Te invitaron a formar parte de ${input.condominiumName} en Krommmino.`,
      `Rol asignado: ${input.invitation.role}.`,
      "",
      `Acepta la invitación en este enlace: ${link}`,
      `El enlace vence el ${input.invitation.expiresAt.toLocaleString("es-CR", { timeZone: "America/Costa_Rica" })}.`,
      "",
      "Si no esperabas esta invitación, puedes ignorar este correo.",
    ].join("\n"),
  })

  if (result.status === "accepted" || result.status === "delivered") {
    await updateDeliveryState({
      invitationId: input.invitation.id,
      actorUserId: input.actorUserId,
      status: "pending",
      sentAt: new Date(),
    })
  } else if (result.status === "uncertain") {
    await updateDeliveryState({
      invitationId: input.invitation.id,
      actorUserId: input.actorUserId,
      status: "delivery_uncertain",
      errorCode: result.errorCode,
    })
  } else {
    await updateDeliveryState({
      invitationId: input.invitation.id,
      actorUserId: input.actorUserId,
      status:
        result.status === "unconfigured"
          ? "provider_unconfigured"
          : "delivery_failed",
      errorCode: result.status === "failed" ? result.errorCode : result.status,
    })
  }

  return getInvitation(input.invitation.id)
}

async function getInvitation(invitationId: string) {
  return getDatabase()
    .select({
      id: condominiumInvitations.id,
      email: condominiumInvitations.email,
      role: condominiumInvitations.role,
      status: condominiumInvitations.status,
      expiresAt: condominiumInvitations.expiresAt,
      lastSentAt: condominiumInvitations.lastSentAt,
      deliveryErrorCode: condominiumInvitations.deliveryErrorCode,
      createdAt: condominiumInvitations.createdAt,
    })
    .from(condominiumInvitations)
    .where(eq(condominiumInvitations.id, invitationId))
    .limit(1)
    .then((rows) => rows.at(0) ?? null)
}

async function markExpiredInvitations(condominiumId: string, now: Date) {
  const db = getDatabase()
  await db.transaction(async (transaction) => {
    const expired = await transaction
      .update(condominiumInvitations)
      .set({ status: "expired", updatedAt: now })
      .where(
        and(
          eq(condominiumInvitations.condominiumId, condominiumId),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES),
          lte(condominiumInvitations.expiresAt, now)
        )
      )
      .returning({ id: condominiumInvitations.id })

    if (expired.length > 0) {
      await transaction.insert(condominiumInvitationEvents).values(
        expired.map(({ id }) => ({
          invitationId: id,
          type: "expired" as const,
        }))
      )
    }
  })
}

export async function listCondominiumInvitations(
  condominiumId: string,
  actorUserId: string
) {
  const actor = await getInvitationActor(condominiumId, actorUserId)
  if ("kind" in actor) return actor

  await markExpiredInvitations(condominiumId, new Date())
  const db = getDatabase()
  const [invitations, seats] = await Promise.all([
    db
      .select({
        id: condominiumInvitations.id,
        email: condominiumInvitations.email,
        role: condominiumInvitations.role,
        status: condominiumInvitations.status,
        expiresAt: condominiumInvitations.expiresAt,
        lastSentAt: condominiumInvitations.lastSentAt,
        deliveryErrorCode: condominiumInvitations.deliveryErrorCode,
        createdAt: condominiumInvitations.createdAt,
      })
      .from(condominiumInvitations)
      .where(
        and(
          eq(condominiumInvitations.condominiumId, condominiumId),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES)
        )
      )
      .orderBy(desc(condominiumInvitations.createdAt)),
    getCondominiumSeatSummary(db, condominiumId),
  ])

  return { kind: "ok" as const, invitations, seats }
}

export async function createCondominiumInvitation(
  condominiumId: string,
  actorUserId: string,
  input: CreateInvitationInput
) {
  const actor = await getInvitationActor(condominiumId, actorUserId)
  if ("kind" in actor) return actor
  if (!canInviteRole(actor.role, input.role)) {
    return { kind: "forbidden" as const }
  }

  const existingAccount = await getDatabase()
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1)
    .then((rows) => rows.at(0))
  if (existingAccount) return { kind: "account-exists" as const }

  const token = randomBytes(32).toString("base64url")
  const tokenHash = hashToken(token)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_MS)
  const db = getDatabase()

  const created = await db.transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${condominiumId}, 0))`
    )

    const active = await transaction
      .select()
      .from(condominiumInvitations)
      .where(
        and(
          eq(condominiumInvitations.condominiumId, condominiumId),
          eq(condominiumInvitations.email, input.email),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))

    if (active && active.expiresAt <= now) {
      await transaction
        .update(condominiumInvitations)
        .set({ status: "expired", updatedAt: now })
        .where(eq(condominiumInvitations.id, active.id))
      await transaction.insert(condominiumInvitationEvents).values({
        invitationId: active.id,
        actorUserId,
        type: "expired",
      })
    } else if (active && active.role !== input.role) {
      return { kind: "role-conflict" as const }
    }

    const latest = active && active.expiresAt > now ? active : null
    let invitation: typeof condominiumInvitations.$inferSelect | undefined
    let eventType: "created" | "resent"

    if (latest) {
      invitation = await transaction
        .update(condominiumInvitations)
        .set({
          invitedByUserId: actorUserId,
          tokenHash,
          status: "pending",
          expiresAt,
          lastSentAt: null,
          deliveryErrorCode: null,
          updatedAt: now,
        })
        .where(eq(condominiumInvitations.id, latest.id))
        .returning()
        .then((rows) => rows.at(0))
      eventType = "resent"
    } else {
      const seats = await getCondominiumSeatSummary(
        transaction,
        condominiumId,
        now
      )
      if (seats?.isAtLimit) {
        return { kind: "seat-limit-reached" as const, seats }
      }

      invitation = await transaction
        .insert(condominiumInvitations)
        .values({
          condominiumId,
          email: input.email,
          role: input.role,
          invitedByUserId: actorUserId,
          tokenHash,
          status: "pending",
          expiresAt,
        })
        .onConflictDoNothing()
        .returning()
        .then((rows) => rows.at(0))

      if (!invitation) return { kind: "invite-conflict" as const }
      eventType = "created"
    }

    if (!invitation) return { kind: "invite-conflict" as const }
    await transaction.insert(condominiumInvitationEvents).values({
      invitationId: invitation.id,
      actorUserId,
      type: eventType,
    })

    const condominiumName = await transaction
      .select({ name: condominiums.name })
      .from(condominiums)
      .where(eq(condominiums.id, condominiumId))
      .limit(1)
      .then((rows) => rows.at(0)?.name)
    if (!condominiumName) return { kind: "not-found" as const }
    return { kind: "created" as const, invitation, condominiumName }
  })

  if (created.kind !== "created") return created
  const invitation = await deliverInvitation({
    invitation: created.invitation,
    actorUserId,
    condominiumName: created.condominiumName,
    token,
  })
  if (!invitation) return { kind: "delivery-update-failed" as const }
  return { kind: "ok" as const, invitation }
}

export async function resendCondominiumInvitation(
  condominiumId: string,
  invitationId: string,
  actorUserId: string
) {
  const actor = await getInvitationActor(condominiumId, actorUserId)
  if ("kind" in actor) return actor
  const db = getDatabase()
  const token = randomBytes(32).toString("base64url")
  const prepared = await db.transaction(async (transaction) => {
    const invitation = await transaction
      .select()
      .from(condominiumInvitations)
      .where(
        and(
          eq(condominiumInvitations.id, invitationId),
          eq(condominiumInvitations.condominiumId, condominiumId),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))
    if (!invitation) return { kind: "not-found" as const }
    if (!canInviteRole(actor.role, invitation.role)) {
      return { kind: "forbidden" as const }
    }

    const now = new Date()
    if (invitation.expiresAt <= now) {
      await transaction
        .update(condominiumInvitations)
        .set({ status: "expired", updatedAt: now })
        .where(eq(condominiumInvitations.id, invitation.id))
      await transaction.insert(condominiumInvitationEvents).values({
        invitationId: invitation.id,
        actorUserId,
        type: "expired",
      })
      return { kind: "expired" as const }
    }

    const nextInvitation = await transaction
      .update(condominiumInvitations)
      .set({
        tokenHash: hashToken(token),
        status: "pending",
        expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
        lastSentAt: null,
        deliveryErrorCode: null,
        updatedAt: now,
      })
      .where(eq(condominiumInvitations.id, invitation.id))
      .returning()
      .then((rows) => rows.at(0))
    if (!nextInvitation) return { kind: "not-found" as const }

    const condominiumName = await transaction
      .select({ name: condominiums.name })
      .from(condominiums)
      .where(eq(condominiums.id, condominiumId))
      .limit(1)
      .then((rows) => rows.at(0)?.name)
    if (!condominiumName) return { kind: "not-found" as const }

    await transaction.insert(condominiumInvitationEvents).values({
      invitationId: invitation.id,
      actorUserId,
      type: "resent",
    })
    return {
      kind: "prepared" as const,
      invitation: nextInvitation,
      condominiumName,
    }
  })
  if (prepared.kind !== "prepared") return prepared

  const sent = await deliverInvitation({
    invitation: prepared.invitation,
    actorUserId,
    condominiumName: prepared.condominiumName,
    token,
  })
  if (!sent) return { kind: "delivery-update-failed" as const }
  return { kind: "ok" as const, invitation: sent }
}

export async function revokeCondominiumInvitation(
  condominiumId: string,
  invitationId: string,
  actorUserId: string
) {
  const actor = await getInvitationActor(condominiumId, actorUserId)
  if ("kind" in actor) return actor
  const db = getDatabase()

  return db.transaction(async (transaction) => {
    const invitation = await transaction
      .select()
      .from(condominiumInvitations)
      .where(
        and(
          eq(condominiumInvitations.id, invitationId),
          eq(condominiumInvitations.condominiumId, condominiumId),
          inArray(condominiumInvitations.status, ACTIVE_INVITATION_STATUSES)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))
    if (!invitation) return { kind: "not-found" as const }
    if (!canInviteRole(actor.role, invitation.role)) {
      return { kind: "forbidden" as const }
    }
    await transaction
      .update(condominiumInvitations)
      .set({
        status: "revoked",
        revokedByUserId: actorUserId,
        revokedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(condominiumInvitations.id, invitation.id))
    await transaction.insert(condominiumInvitationEvents).values({
      invitationId: invitation.id,
      actorUserId,
      type: "revoked",
    })
    return { kind: "ok" as const }
  })
}

export async function getPublicInvitation(token: string) {
  const db = getDatabase()
  const tokenHash = hashToken(token)
  const invitation = await db
    .select({
      id: condominiumInvitations.id,
      condominiumId: condominiumInvitations.condominiumId,
      condominiumName: condominiums.name,
      email: condominiumInvitations.email,
      role: condominiumInvitations.role,
      status: condominiumInvitations.status,
      expiresAt: condominiumInvitations.expiresAt,
    })
    .from(condominiumInvitations)
    .innerJoin(
      condominiums,
      eq(condominiums.id, condominiumInvitations.condominiumId)
    )
    .where(eq(condominiumInvitations.tokenHash, tokenHash))
    .limit(1)
    .then((rows) => rows.at(0))

  if (!invitation) return { kind: "not-found" as const }
  if (invitation.expiresAt <= new Date()) {
    if (
      ACTIVE_INVITATION_STATUSES.some((status) => status === invitation.status)
    ) {
      await db.transaction(async (transaction) => {
        await transaction
          .update(condominiumInvitations)
          .set({ status: "expired", updatedAt: new Date() })
          .where(eq(condominiumInvitations.id, invitation.id))
        await transaction.insert(condominiumInvitationEvents).values({
          invitationId: invitation.id,
          type: "expired",
        })
      })
    }
    return { kind: "expired" as const }
  }
  if (
    !ACCEPTABLE_INVITATION_STATUSES.some(
      (status) => status === invitation.status
    )
  ) {
    return { kind: "not-found" as const }
  }
  return { kind: "ok" as const, invitation }
}

export async function acceptCondominiumInvitation(
  token: string,
  actorUserId: string,
  actorEmail: string
) {
  const tokenHash = hashToken(token)
  const db = getDatabase()
  return db.transaction(async (transaction) => {
    const invitation = await transaction
      .select()
      .from(condominiumInvitations)
      .where(eq(condominiumInvitations.tokenHash, tokenHash))
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))
    if (!invitation) return { kind: "not-found" as const }
    if (
      !ACCEPTABLE_INVITATION_STATUSES.some(
        (status) => status === invitation.status
      )
    ) {
      return { kind: "not-found" as const }
    }
    const now = new Date()
    if (invitation.expiresAt <= now) {
      await transaction
        .update(condominiumInvitations)
        .set({ status: "expired", updatedAt: now })
        .where(eq(condominiumInvitations.id, invitation.id))
      await transaction.insert(condominiumInvitationEvents).values({
        invitationId: invitation.id,
        type: "expired",
      })
      return { kind: "expired" as const }
    }
    if (invitation.email !== actorEmail.trim().toLowerCase()) {
      return { kind: "email-mismatch" as const }
    }

    const activeMembership = await transaction
      .select({ id: condominiumMemberships.id })
      .from(condominiumMemberships)
      .where(
        and(
          eq(condominiumMemberships.condominiumId, invitation.condominiumId),
          eq(condominiumMemberships.userId, actorUserId),
          isNull(condominiumMemberships.revokedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))

    if (activeMembership) {
      await transaction
        .update(condominiumInvitations)
        .set({ status: "already_member", updatedAt: now })
        .where(eq(condominiumInvitations.id, invitation.id))
      await transaction.insert(condominiumInvitationEvents).values({
        invitationId: invitation.id,
        actorUserId,
        type: "already_member",
      })
      return { kind: "already-member" as const }
    }

    const membership = await transaction
      .insert(condominiumMemberships)
      .values({
        condominiumId: invitation.condominiumId,
        userId: actorUserId,
        role: invitation.role,
      })
      .onConflictDoNothing()
      .returning({ id: condominiumMemberships.id })
      .then((rows) => rows.at(0))
    if (!membership) {
      await transaction
        .update(condominiumInvitations)
        .set({ status: "already_member", updatedAt: now })
        .where(eq(condominiumInvitations.id, invitation.id))
      await transaction.insert(condominiumInvitationEvents).values({
        invitationId: invitation.id,
        actorUserId,
        type: "already_member",
      })
      return { kind: "already-member" as const }
    }

    await transaction
      .update(condominiumInvitations)
      .set({
        status: "accepted",
        acceptedByUserId: actorUserId,
        acceptedAt: now,
        updatedAt: now,
      })
      .where(eq(condominiumInvitations.id, invitation.id))
    await transaction.insert(condominiumInvitationEvents).values({
      invitationId: invitation.id,
      actorUserId,
      type: "accepted",
    })
    return { kind: "ok" as const, condominiumId: invitation.condominiumId }
  })
}
