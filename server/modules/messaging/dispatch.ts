import { and, asc, eq, inArray, lt } from "drizzle-orm"
import { getDatabase } from "@server/db"
import {
  condominiumMailSettings,
  messageCampaigns,
  messageRecipients,
} from "@server/db/schema/messaging"
import { createMailProviderAdapter } from "./provider"

const CAMPAIGN_BATCH_SIZE = 10
const RECIPIENT_BATCH_SIZE = 20
const STALE_DELIVERY_MS = 2 * 60 * 1000

export async function dispatchMessageCampaigns() {
  const database = getDatabase()
  const staleBefore = new Date(Date.now() - STALE_DELIVERY_MS)

  await database
    .update(messageRecipients)
    .set({
      status: "needs_reconciliation",
      errorCode: "delivery_outcome_unknown",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(messageRecipients.status, "processing"),
        lt(messageRecipients.lastAttemptAt, staleBefore)
      )
    )

  const activeCampaigns = await database
    .select({
      id: messageCampaigns.id,
      condominiumId: messageCampaigns.condominiumId,
    })
    .from(messageCampaigns)
    .where(inArray(messageCampaigns.status, ["pending", "processing"]))
    .orderBy(asc(messageCampaigns.createdAt))
    .limit(CAMPAIGN_BATCH_SIZE)
  const unconfiguredCampaigns = await database
    .select({
      id: messageCampaigns.id,
      condominiumId: messageCampaigns.condominiumId,
    })
    .from(messageCampaigns)
    .where(eq(messageCampaigns.status, "provider_unconfigured"))
    .orderBy(asc(messageCampaigns.createdAt))
    .limit(CAMPAIGN_BATCH_SIZE)
  const campaigns = [...activeCampaigns, ...unconfiguredCampaigns]

  let attemptedRecipients = 0
  for (const campaign of campaigns) {
    attemptedRecipients += await dispatchCampaign(
      campaign.id,
      campaign.condominiumId
    )
  }

  return { campaignsVisited: campaigns.length, attemptedRecipients }
}

async function dispatchCampaign(campaignId: string, condominiumId: string) {
  const database = getDatabase()
  const settings = await database
    .select()
    .from(condominiumMailSettings)
    .where(eq(condominiumMailSettings.condominiumId, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))

  const configuration = settings
    ? {
        provider: settings.provider,
        fromName: settings.fromName,
        fromEmail: settings.fromEmail,
        host: settings.host,
        port: settings.port,
        encryption: settings.encryption,
        username: settings.username,
        credentialReference: settings.credentialReference,
      }
    : null
  const provider = createMailProviderAdapter(configuration)

  if (!configuration || !provider.configured) {
    await database
      .update(messageCampaigns)
      .set({ status: "provider_unconfigured" })
      .where(eq(messageCampaigns.id, campaignId))
    return 0
  }

  await database
    .update(messageCampaigns)
    .set({ status: "processing" })
    .where(eq(messageCampaigns.id, campaignId))

  let attemptedRecipients = 0
  for (let index = 0; index < RECIPIENT_BATCH_SIZE; index += 1) {
    const recipient = await claimNextRecipient(campaignId)
    if (!recipient) break
    attemptedRecipients += 1

    const result = await provider.send(configuration, {
      idempotencyKey: `${campaignId}:${recipient.id}`,
      to: recipient.email,
      subject: recipient.subjectSnapshot,
      body: recipient.bodySnapshot,
    })

    if (result.status === "unconfigured") {
      await database
        .update(messageRecipients)
        .set({
          status: "pending",
          attemptCount: Math.max(0, recipient.attemptCount - 1),
          errorCode: null,
          updatedAt: new Date(),
        })
        .where(eq(messageRecipients.id, recipient.id))
      await database
        .update(messageCampaigns)
        .set({ status: "provider_unconfigured" })
        .where(eq(messageCampaigns.id, campaignId))
      break
    }

    await database
      .update(messageRecipients)
      .set({
        status:
          result.status === "accepted" || result.status === "delivered"
            ? result.status
            : result.status === "uncertain"
              ? "needs_reconciliation"
              : "failed",
        providerMessageId:
          "providerMessageId" in result
            ? (result.providerMessageId ?? null)
            : null,
        errorCode: "errorCode" in result ? result.errorCode : null,
        updatedAt: new Date(),
      })
      .where(eq(messageRecipients.id, recipient.id))
  }

  await updateCampaignStatus(campaignId)
  return attemptedRecipients
}

async function claimNextRecipient(campaignId: string) {
  const database = getDatabase()
  return database.transaction(async (transaction) => {
    const recipient = await transaction
      .select()
      .from(messageRecipients)
      .where(
        and(
          eq(messageRecipients.campaignId, campaignId),
          eq(messageRecipients.status, "pending")
        )
      )
      .orderBy(asc(messageRecipients.createdAt))
      .for("update", { skipLocked: true })
      .limit(1)
      .then((rows) => rows.at(0))

    if (!recipient) return null
    const now = new Date()
    await transaction
      .update(messageRecipients)
      .set({
        status: "processing",
        attemptCount: recipient.attemptCount + 1,
        lastAttemptAt: now,
        errorCode: null,
        updatedAt: now,
      })
      .where(eq(messageRecipients.id, recipient.id))

    return { ...recipient, attemptCount: recipient.attemptCount + 1 }
  })
}

async function updateCampaignStatus(campaignId: string) {
  const database = getDatabase()
  const recipients = await database
    .select({ status: messageRecipients.status })
    .from(messageRecipients)
    .where(eq(messageRecipients.campaignId, campaignId))

  const has = (status: (typeof recipients)[number]["status"]) =>
    recipients.some((recipient) => recipient.status === status)

  const nextStatus =
    has("pending") || has("processing")
      ? "processing"
      : has("needs_reconciliation")
        ? "needs_reconciliation"
        : has("failed")
          ? "partial"
          : "complete"

  await database
    .update(messageCampaigns)
    .set({ status: nextStatus })
    .where(eq(messageCampaigns.id, campaignId))
}
