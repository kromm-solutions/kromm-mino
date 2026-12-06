import { createHash } from "node:crypto"
import { and, desc, eq, inArray } from "drizzle-orm"
import { getDatabase } from "@server/db"
import {
  messageCampaigns,
  messageRecipients,
  messagePreviews,
} from "@server/db/schema/messaging"
import { getMessagingAccess } from "./access"
import { getPreviewForConfirmation, revalidateMessagePreview } from "./preview"
import type { FrozenMessageRecipient } from "@server/db/schema/messaging"

type CampaignRequest = {
  previewId: string
  idempotencyKey: string
}

export async function listMessageCampaigns(
  condominiumId: string,
  userId: string
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const campaigns = await getDatabase()
    .select({
      id: messageCampaigns.id,
      status: messageCampaigns.status,
      templateVersion: messageCampaigns.templateVersion,
      retryOfCampaignId: messageCampaigns.retryOfCampaignId,
      createdAt: messageCampaigns.createdAt,
    })
    .from(messageCampaigns)
    .where(eq(messageCampaigns.condominiumId, condominiumId))
    .orderBy(desc(messageCampaigns.createdAt))
    .limit(100)

  const campaignIds = campaigns.map((campaign) => campaign.id)
  const countRows = campaignIds.length
    ? await getDatabase()
        .select({ campaignId: messageRecipients.campaignId })
        .from(messageRecipients)
        .where(inArray(messageRecipients.campaignId, campaignIds))
    : []
  const counts = new Map<string, number>()
  for (const row of countRows) {
    counts.set(row.campaignId, (counts.get(row.campaignId) ?? 0) + 1)
  }

  return {
    kind: "ok" as const,
    campaigns: campaigns.map((campaign) => ({
      ...campaign,
      recipientCount: counts.get(campaign.id) ?? 0,
    })),
  }
}

export async function getMessageCampaign(
  condominiumId: string,
  userId: string,
  campaignId: string
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const campaign = await getDatabase()
    .select()
    .from(messageCampaigns)
    .where(
      and(
        eq(messageCampaigns.id, campaignId),
        eq(messageCampaigns.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!campaign) return { kind: "not-found" as const }

  const recipients = await getDatabase()
    .select({
      id: messageRecipients.id,
      email: messageRecipients.email,
      recipientName: messageRecipients.recipientName,
      filialCode: messageRecipients.filialCode,
      subject: messageRecipients.subjectSnapshot,
      body: messageRecipients.bodySnapshot,
      status: messageRecipients.status,
      providerMessageId: messageRecipients.providerMessageId,
      errorCode: messageRecipients.errorCode,
      attemptCount: messageRecipients.attemptCount,
      lastAttemptAt: messageRecipients.lastAttemptAt,
      retryOfRecipientId: messageRecipients.retryOfRecipientId,
    })
    .from(messageRecipients)
    .where(eq(messageRecipients.campaignId, campaign.id))
    .orderBy(messageRecipients.createdAt)

  return { kind: "ok" as const, campaign, recipients }
}

export async function confirmMessageCampaign(
  condominiumId: string,
  userId: string,
  input: CampaignRequest
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const requestHash = hash({
    action: "confirm",
    previewId: input.previewId,
  })
  const prior = await findByIdempotencyKey(condominiumId, input.idempotencyKey)
  if (prior) return idempotencyResult(prior, requestHash)

  const preview = await getPreviewForConfirmation(
    condominiumId,
    userId,
    input.previewId
  )
  if (!preview) return { kind: "not-found" as const }

  const validation = await revalidateMessagePreview(
    condominiumId,
    userId,
    preview
  )
  if (validation.kind !== "ok") return validation

  return getDatabase().transaction(async (transaction) => {
    const existing = await transaction
      .select()
      .from(messageCampaigns)
      .where(
        and(
          eq(messageCampaigns.condominiumId, condominiumId),
          eq(messageCampaigns.idempotencyKey, input.idempotencyKey)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (existing) return idempotencyResult(existing, requestHash)

    const lockedPreview = await transaction
      .select()
      .from(messagePreviews)
      .where(
        and(
          eq(messagePreviews.id, input.previewId),
          eq(messagePreviews.condominiumId, condominiumId),
          eq(messagePreviews.createdByUserId, userId)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))
    if (!lockedPreview || lockedPreview.consumedAt) {
      const campaignForPreview = await transaction
        .select()
        .from(messageCampaigns)
        .where(eq(messageCampaigns.previewId, input.previewId))
        .limit(1)
        .then((rows) => rows.at(0))
      return campaignForPreview
        ? { kind: "preview-used" as const, campaign: campaignForPreview }
        : { kind: "stale-preview" as const }
    }

    const campaign = await transaction
      .insert(messageCampaigns)
      .values({
        condominiumId,
        createdByUserId: userId,
        previewId: input.previewId,
        listVersionId: validation.data.listVersionId,
        templateVersionId: validation.data.templateVersion.id,
        templateVersion: validation.data.templateVersion.version,
        subjectTemplate: validation.data.templateVersion.subject,
        bodyTemplate: validation.data.templateVersion.body,
        status: "pending",
        idempotencyKey: input.idempotencyKey,
        requestHash,
      })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))
    if (!campaign) {
      const raceWinner = await transaction
        .select()
        .from(messageCampaigns)
        .where(
          and(
            eq(messageCampaigns.condominiumId, condominiumId),
            eq(messageCampaigns.idempotencyKey, input.idempotencyKey)
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (raceWinner) return idempotencyResult(raceWinner, requestHash)
      return { kind: "preview-used" as const }
    }

    const recipientRows = validation.data.recipients.map((recipient) =>
      toRecipientInsert(campaign.id, recipient)
    )
    await transaction.insert(messageRecipients).values(recipientRows)
    await transaction
      .update(messagePreviews)
      .set({ consumedAt: new Date() })
      .where(eq(messagePreviews.id, input.previewId))

    return {
      kind: "ok" as const,
      campaign,
      recipientCount: recipientRows.length,
      providerStatus: "queued" as const,
    }
  })
}

export async function retryFailedRecipients(
  condominiumId: string,
  userId: string,
  originalCampaignId: string,
  idempotencyKey: string
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const requestHash = hash({
    action: "retry",
    originalCampaignId,
  })
  const prior = await findByIdempotencyKey(condominiumId, idempotencyKey)
  if (prior) return idempotencyResult(prior, requestHash)

  return getDatabase().transaction(async (transaction) => {
    const originalCampaign = await transaction
      .select()
      .from(messageCampaigns)
      .where(
        and(
          eq(messageCampaigns.id, originalCampaignId),
          eq(messageCampaigns.condominiumId, condominiumId)
        )
      )
      .for("update")
      .limit(1)
      .then((rows) => rows.at(0))
    if (!originalCampaign) return { kind: "not-found" as const }

    const existing = await transaction
      .select()
      .from(messageCampaigns)
      .where(
        and(
          eq(messageCampaigns.condominiumId, condominiumId),
          eq(messageCampaigns.idempotencyKey, idempotencyKey)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (existing) return idempotencyResult(existing, requestHash)

    const failedRecipients = await transaction
      .select()
      .from(messageRecipients)
      .where(
        and(
          eq(messageRecipients.campaignId, originalCampaign.id),
          eq(messageRecipients.status, "failed")
        )
      )
      .for("update")
    if (!failedRecipients.length)
      return { kind: "no-failed-recipients" as const }

    const retriedRows = await transaction
      .select({ sourceId: messageRecipients.retryOfRecipientId })
      .from(messageRecipients)
      .where(
        inArray(
          messageRecipients.retryOfRecipientId,
          failedRecipients.map((recipient) => recipient.id)
        )
      )
    const retriedSourceIds = new Set(
      retriedRows.flatMap((row) => (row.sourceId ? [row.sourceId] : []))
    )
    const retryable = failedRecipients.filter(
      (recipient) => !retriedSourceIds.has(recipient.id)
    )
    if (!retryable.length) return { kind: "already-retried" as const }

    const campaign = await transaction
      .insert(messageCampaigns)
      .values({
        condominiumId,
        createdByUserId: userId,
        previewId: null,
        listVersionId: originalCampaign.listVersionId,
        templateVersionId: originalCampaign.templateVersionId,
        templateVersion: originalCampaign.templateVersion,
        subjectTemplate: originalCampaign.subjectTemplate,
        bodyTemplate: originalCampaign.bodyTemplate,
        status: "pending",
        idempotencyKey,
        requestHash,
        retryOfCampaignId: originalCampaign.id,
      })
      .onConflictDoNothing()
      .returning()
      .then((rows) => rows.at(0))
    if (!campaign) {
      const raceWinner = await transaction
        .select()
        .from(messageCampaigns)
        .where(
          and(
            eq(messageCampaigns.condominiumId, condominiumId),
            eq(messageCampaigns.idempotencyKey, idempotencyKey)
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (raceWinner) return idempotencyResult(raceWinner, requestHash)
      return { kind: "retry-conflict" as const }
    }

    await transaction.insert(messageRecipients).values(
      retryable.map((recipient) => ({
        campaignId: campaign.id,
        recipientKey: recipient.recipientKey,
        email: recipient.email,
        recipientName: recipient.recipientName,
        filialCode: recipient.filialCode,
        subjectSnapshot: recipient.subjectSnapshot,
        bodySnapshot: recipient.bodySnapshot,
        status: "pending" as const,
        providerMessageId: null,
        errorCode: null,
        attemptCount: 0,
        lastAttemptAt: null,
        retryOfRecipientId: recipient.id,
      }))
    )

    return {
      kind: "ok" as const,
      campaign,
      recipientCount: retryable.length,
      providerStatus: "queued" as const,
    }
  })
}

async function findByIdempotencyKey(condominiumId: string, key: string) {
  const campaign = await getDatabase()
    .select()
    .from(messageCampaigns)
    .where(
      and(
        eq(messageCampaigns.condominiumId, condominiumId),
        eq(messageCampaigns.idempotencyKey, key)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  return campaign ?? null
}

function idempotencyResult(
  campaign: typeof messageCampaigns.$inferSelect,
  requestHash: string
) {
  return campaign.requestHash === requestHash
    ? { kind: "idempotent" as const, campaign }
    : { kind: "idempotency-conflict" as const }
}

function toRecipientInsert(
  campaignId: string,
  recipient: FrozenMessageRecipient
) {
  return {
    campaignId,
    recipientKey: hash(recipient.email.trim().toLowerCase()),
    email: recipient.email,
    recipientName: recipient.recipientName,
    filialCode: recipient.filialCode,
    subjectSnapshot: recipient.subject,
    bodySnapshot: recipient.body,
    status: "pending" as const,
    attemptCount: 0,
  }
}

function hash(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex")
}
