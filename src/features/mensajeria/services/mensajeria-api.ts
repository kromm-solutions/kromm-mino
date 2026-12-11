import type { CondominiumMember } from "@/features/miembros/services/miembros-api"

export type MessageTemplate = {
  id: string
  templateKey: string
  name: string
  version: number
  subject: string
  body: string
  status: "active" | "archived"
  createdAt: string
}

export type MailingList = {
  id: string
  listKey: string
  name: string
  version: number
  status: "active" | "archived"
  createdAt: string
}

export type MessageCampaign = {
  id: string
  status:
    | "pending"
    | "processing"
    | "partial"
    | "complete"
    | "needs_reconciliation"
    | "provider_unconfigured"
  templateVersion: number
  retryOfCampaignId: string | null
  createdAt: string
  recipientCount: number
}

export type CampaignRecipient = {
  id: string
  email: string
  recipientName: string
  filialCode: string | null
  subject: string
  body: string
  status:
    | "pending"
    | "processing"
    | "accepted"
    | "delivered"
    | "failed"
    | "needs_reconciliation"
  providerMessageId: string | null
  errorCode: string | null
  attemptCount: number
  lastAttemptAt: string | null
  retryOfRecipientId: string | null
}

export type MailSettings = {
  id: string
  condominiumId: string
  provider: "smtp" | "sendgrid" | "mailgun" | "postmark"
  fromName: string
  fromEmail: string
  host: string | null
  port: number | null
  encryption: "none" | "ssl" | "starttls"
  username: string | null
  credentialConfigured: boolean
  providerAvailability: "unconfigured" | "connected" | "failed"
  updatedAt: string
} | null

export type PreviewIssue = {
  code:
    "no_recipients" | "missing_value" | "invalid_resolution" | "inactive_member"
  email?: string
  variables?: string[]
}

export type MessagePreview = {
  id?: string
  canConfirm: boolean
  expiresAt?: string
  recipientCount: number
  duplicateCount: number
  issues: PreviewIssue[]
  conflicts: Array<{
    email: string
    candidates: Array<{
      recipientRef: string
      recipientName: string
      filialCode: string | null
    }>
  }>
  samples: Array<{
    email: string
    recipientName: string
    filialCode: string | null
    subject: string
    body: string
  }>
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  })
  const payload = (await response.json()) as { data?: T; error?: string }
  if (!response.ok || payload.data === undefined) {
    throw new Error(payload.error ?? "No se pudo completar la operación.")
  }
  return payload.data
}

function base(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export function listMessageTemplates(condominiumId: string) {
  return request<MessageTemplate[]>(`${base(condominiumId)}/message-templates`)
}

export function createMessageTemplate(
  condominiumId: string,
  input: { name: string; subject: string; body: string }
) {
  return request<MessageTemplate>(`${base(condominiumId)}/message-templates`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateMessageTemplate(
  condominiumId: string,
  input: {
    templateKey: string
    expectedVersion: number
    name?: string
    subject?: string
    body?: string
    status?: "active" | "archived"
  }
) {
  return request<MessageTemplate>(`${base(condominiumId)}/message-templates`, {
    method: "PATCH",
    body: JSON.stringify(input),
  })
}

export function listMailingLists(condominiumId: string) {
  return request<MailingList[]>(`${base(condominiumId)}/mailing-lists`)
}

export function createMailingList(
  condominiumId: string,
  input: {
    name: string
    members: Array<{ membershipId: string }>
  }
) {
  return request<MailingList>(`${base(condominiumId)}/mailing-lists`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function archiveMailingList(condominiumId: string, list: MailingList) {
  return request<MailingList>(`${base(condominiumId)}/mailing-lists`, {
    method: "PATCH",
    body: JSON.stringify({
      listKey: list.listKey,
      expectedVersion: list.version,
      status: "archived",
    }),
  })
}

export function getMailSettings(condominiumId: string) {
  return request<MailSettings>(`${base(condominiumId)}/mail-settings`)
}

export function saveMailSettings(
  condominiumId: string,
  input: {
    provider: NonNullable<MailSettings>["provider"]
    fromName: string
    fromEmail: string
    host?: string | null
    port?: number | null
    encryption: NonNullable<MailSettings>["encryption"]
    username?: string | null
    credentialReference?: string | null
  }
) {
  return request<MailSettings>(`${base(condominiumId)}/mail-settings`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function checkMailSettings(condominiumId: string) {
  return request<{
    status: "unconfigured" | "connected" | "failed"
    errorCode?: string
  }>(`${base(condominiumId)}/mail-settings`, {
    method: "POST",
    body: JSON.stringify({ action: "check-connection" }),
  })
}

export function previewMessage(
  condominiumId: string,
  input: { templateVersionId: string; listVersionId: string }
) {
  return request<MessagePreview>(`${base(condominiumId)}/messages/preview`, {
    method: "POST",
    body: JSON.stringify({
      templateVersionId: input.templateVersionId,
      selection: { kind: "list", listVersionId: input.listVersionId },
    }),
  })
}

export function confirmMessage(
  condominiumId: string,
  previewId: string,
  idempotencyKey: string
) {
  return request<{ id: string; status: MessageCampaign["status"] }>(
    `${base(condominiumId)}/messages`,
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ previewId }),
    }
  )
}

export function listMessageCampaigns(condominiumId: string) {
  return request<MessageCampaign[]>(`${base(condominiumId)}/messages`)
}

export function getMessageCampaign(condominiumId: string, campaignId: string) {
  return request<{
    campaign: MessageCampaign
    recipients: CampaignRecipient[]
  }>(`${base(condominiumId)}/messages/${encodeURIComponent(campaignId)}`)
}

export function retryFailedMessage(
  condominiumId: string,
  campaignId: string,
  idempotencyKey: string
) {
  return request<MessageCampaign>(
    `${base(condominiumId)}/messages/${encodeURIComponent(campaignId)}/retry`,
    { method: "POST", headers: { "Idempotency-Key": idempotencyKey } }
  )
}

export type ResidentRecipient = Pick<CondominiumMember, "id" | "name" | "email">
