import { createHash } from "node:crypto"
import { and, eq, inArray, isNotNull, isNull, gt, lte, or } from "drizzle-orm"
import { getDatabase } from "@server/db"
import { condominiumMemberships, condominiums, user } from "@server/db/schema"
import { condominiumUnits, unitMemberships } from "@server/db/schema/units"
import {
  mailingListMembers,
  mailingListVersions,
  messagePreviews,
  messageTemplateVersions,
  type FrozenMessageRecipient,
  type MessageResolutionSnapshot,
  type MessageSelectionSnapshot,
} from "@server/db/schema/messaging"
import { getMessagingAccess } from "./access"
import {
  renderMessageTemplate,
  variablesIn,
  type MessageVariables,
} from "./template-rendering"
import type { PreviewMessageInput } from "./validation"

type RecipientCandidate = {
  membershipId: string
  unitMembershipId: string | null
  email: string
  recipientName: string
  filialCode: string | null
  recipientRef: string
}

type PreviewIssue = {
  code:
    "no_recipients" | "missing_value" | "invalid_resolution" | "inactive_member"
  email?: string
  variables?: string[]
}

type RecipientConflict = {
  email: string
  candidates: Array<{
    recipientRef: string
    recipientName: string
    filialCode: string | null
  }>
}

type PreparedPreview = {
  condominiumName: string
  listVersionId: string | null
  templateVersion: typeof messageTemplateVersions.$inferSelect
  selection: MessageSelectionSnapshot
  resolutions: MessageResolutionSnapshot
  recipients: FrozenMessageRecipient[]
  snapshotHash: string
  duplicateCount: number
  conflicts: RecipientConflict[]
  issues: PreviewIssue[]
}

export async function createMessagePreview(
  condominiumId: string,
  userId: string,
  input: PreviewMessageInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const prepared = await preparePreview(condominiumId, input)
  if (prepared.kind !== "ok") return prepared

  const canConfirm =
    prepared.data.recipients.length > 0 &&
    prepared.data.issues.length === 0 &&
    prepared.data.conflicts.length === 0
  if (!canConfirm) {
    return {
      kind: "ok" as const,
      preview: {
        canConfirm: false,
        recipientCount: prepared.data.recipients.length,
        duplicateCount: prepared.data.duplicateCount,
        issues: prepared.data.issues,
        conflicts: prepared.data.conflicts,
        samples: prepared.data.recipients.slice(0, 3).map(sampleRecipient),
      },
    }
  }

  const now = new Date()
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000)
  const [preview] = await getDatabase()
    .insert(messagePreviews)
    .values({
      condominiumId,
      createdByUserId: userId,
      listVersionId: prepared.data.listVersionId,
      templateVersionId: prepared.data.templateVersion.id,
      selection: prepared.data.selection,
      resolutions: prepared.data.resolutions,
      recipients: prepared.data.recipients,
      subjectTemplate: prepared.data.templateVersion.subject,
      bodyTemplate: prepared.data.templateVersion.body,
      snapshotHash: prepared.data.snapshotHash,
      expiresAt,
    })
    .returning({ id: messagePreviews.id })

  return {
    kind: "ok" as const,
    preview: {
      id: preview.id,
      canConfirm: true,
      expiresAt,
      recipientCount: prepared.data.recipients.length,
      duplicateCount: prepared.data.duplicateCount,
      issues: [],
      conflicts: [],
      samples: prepared.data.recipients.slice(0, 3).map(sampleRecipient),
    },
  }
}

export async function revalidateMessagePreview(
  condominiumId: string,
  userId: string,
  preview: typeof messagePreviews.$inferSelect
) {
  if (
    preview.condominiumId !== condominiumId ||
    preview.createdByUserId !== userId ||
    preview.expiresAt <= new Date() ||
    preview.consumedAt !== null
  ) {
    return { kind: "stale-preview" as const }
  }

  const selection = preview.selection
  const input: PreviewMessageInput = {
    templateVersionId: preview.templateVersionId,
    selection:
      selection.kind === "list"
        ? { kind: "list", listVersionId: selection.listVersionId! }
        : {
            kind: "recipients",
            recipients: (selection.recipients ?? []).map((recipient) => ({
              membershipId: recipient.membershipId,
              unitMembershipId: recipient.unitMembershipId,
            })),
          },
    resolutions: preview.resolutions,
  }

  const current = await preparePreview(condominiumId, input)
  if (
    current.kind !== "ok" ||
    current.data.issues.length > 0 ||
    current.data.conflicts.length > 0 ||
    current.data.snapshotHash !== preview.snapshotHash
  ) {
    return { kind: "stale-preview" as const }
  }

  return { kind: "ok" as const, data: current.data }
}

export async function getPreviewForConfirmation(
  condominiumId: string,
  userId: string,
  previewId: string
) {
  return getDatabase()
    .select()
    .from(messagePreviews)
    .where(
      and(
        eq(messagePreviews.id, previewId),
        eq(messagePreviews.condominiumId, condominiumId),
        eq(messagePreviews.createdByUserId, userId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0) ?? null)
}

async function preparePreview(
  condominiumId: string,
  input: PreviewMessageInput
): Promise<
  | { kind: "ok"; data: PreparedPreview }
  | { kind: "not-found" }
  | { kind: "inactive-list" }
  | { kind: "inactive-template" }
> {
  const condominium = await getDatabase()
    .select({ id: condominiums.id, name: condominiums.name })
    .from(condominiums)
    .where(eq(condominiums.id, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))
  if (!condominium) return { kind: "not-found" }

  const templateVersion = await getDatabase()
    .select()
    .from(messageTemplateVersions)
    .where(
      and(
        eq(messageTemplateVersions.id, input.templateVersionId),
        eq(messageTemplateVersions.condominiumId, condominiumId),
        eq(messageTemplateVersions.isCurrent, true),
        eq(messageTemplateVersions.status, "active")
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!templateVersion) return { kind: "inactive-template" }

  let listVersionId: string | null = null
  let candidates: RecipientCandidate[] = []
  const issues: PreviewIssue[] = []

  if (input.selection.kind === "list") {
    const list = await getDatabase()
      .select({ id: mailingListVersions.id })
      .from(mailingListVersions)
      .where(
        and(
          eq(mailingListVersions.id, input.selection.listVersionId),
          eq(mailingListVersions.condominiumId, condominiumId),
          eq(mailingListVersions.isCurrent, true),
          eq(mailingListVersions.status, "active")
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!list) return { kind: "inactive-list" }
    listVersionId = list.id
    candidates = await resolveMailingList(listVersionId, condominiumId)
  } else {
    const explicit = await resolveExplicitRecipients(
      condominiumId,
      input.selection.recipients
    )
    candidates = explicit.candidates
    issues.push(...explicit.issues)
  }

  if (candidates.length === 0 && issues.length === 0) {
    issues.push({ code: "no_recipients" })
  }

  const usedVariables = variablesIn(
    templateVersion.subject,
    templateVersion.body
  )
  const resolutionResult = deduplicateCandidates(
    candidates,
    input.resolutions ?? [],
    usedVariables
  )
  issues.push(...resolutionResult.issues)

  const unknownVariables = usedVariables.filter(
    (name) =>
      name !== "condominiumName" &&
      name !== "filialCode" &&
      name !== "recipientName"
  )
  if (unknownVariables.length) {
    issues.push({ code: "invalid_resolution", variables: unknownVariables })
  }

  const missingIssues: PreviewIssue[] = []
  const recipients: FrozenMessageRecipient[] = []
  for (const candidate of resolutionResult.recipients) {
    const variables: MessageVariables = {
      condominiumName: condominium.name.trim() || null,
      filialCode: candidate.filialCode?.trim() || null,
      recipientName: candidate.recipientName.trim() || null,
    }
    const missing = usedVariables.filter((variable) => {
      if (
        variable !== "condominiumName" &&
        variable !== "filialCode" &&
        variable !== "recipientName"
      ) {
        return false
      }
      return !variables[variable]?.trim()
    })
    if (missing.length) {
      missingIssues.push({
        code: "missing_value",
        email: candidate.email,
        variables: missing,
      })
      continue
    }

    recipients.push({
      membershipId: candidate.membershipId,
      unitMembershipId: candidate.unitMembershipId,
      email: candidate.email,
      recipientName: candidate.recipientName,
      filialCode: candidate.filialCode,
      subject: renderMessageTemplate(templateVersion.subject, variables),
      body: renderMessageTemplate(templateVersion.body, variables),
    })
  }
  issues.push(...missingIssues)

  const selection: MessageSelectionSnapshot =
    input.selection.kind === "list"
      ? { kind: "list", listVersionId: listVersionId ?? undefined }
      : {
          kind: "recipients",
          recipients: input.selection.recipients
            .map((recipient) => ({
              membershipId: recipient.membershipId,
              unitMembershipId: recipient.unitMembershipId ?? null,
            }))
            .sort(compareReferences),
        }
  const resolutions: MessageResolutionSnapshot = [
    ...(input.resolutions ?? []),
  ].sort((left, right) => left.email.localeCompare(right.email))
  const snapshotHash = createHash("sha256")
    .update(
      JSON.stringify({
        condominiumName: condominium.name,
        templateVersionId: templateVersion.id,
        subjectTemplate: templateVersion.subject,
        bodyTemplate: templateVersion.body,
        selection,
        resolutions,
        recipients: recipients.sort((left, right) =>
          left.email.localeCompare(right.email)
        ),
      })
    )
    .digest("hex")

  return {
    kind: "ok",
    data: {
      condominiumName: condominium.name,
      listVersionId,
      templateVersion,
      selection,
      resolutions,
      recipients,
      snapshotHash,
      duplicateCount: resolutionResult.duplicateCount,
      conflicts: resolutionResult.conflicts,
      issues,
    },
  }
}

async function resolveMailingList(
  listVersionId: string,
  condominiumId: string
) {
  const rows = await getDatabase()
    .select({
      membershipId: condominiumMemberships.id,
      unitMembershipId: unitMemberships.id,
      email: user.email,
      recipientName: user.name,
      filialCode: condominiumUnits.number,
    })
    .from(mailingListMembers)
    .innerJoin(
      condominiumMemberships,
      eq(mailingListMembers.condominiumMembershipId, condominiumMemberships.id)
    )
    .innerJoin(user, eq(condominiumMemberships.userId, user.id))
    .leftJoin(
      unitMemberships,
      and(
        eq(mailingListMembers.unitMembershipId, unitMemberships.id),
        isNull(unitMemberships.revokedAt),
        lte(unitMemberships.validFrom, new Date()),
        or(
          isNull(unitMemberships.validUntil),
          gt(unitMemberships.validUntil, new Date())
        )
      )
    )
    .leftJoin(
      condominiumUnits,
      and(
        eq(unitMemberships.unitId, condominiumUnits.id),
        eq(condominiumUnits.condominiumId, condominiumId)
      )
    )
    .where(
      and(
        eq(mailingListMembers.listVersionId, listVersionId),
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(condominiumMemberships.role, "resident"),
        isNull(condominiumMemberships.revokedAt),
        or(
          isNull(mailingListMembers.unitMembershipId),
          isNotNull(unitMemberships.id)
        )
      )
    )

  return rows.map((row) => toCandidate(row))
}

async function resolveExplicitRecipients(
  condominiumId: string,
  requested: Array<{ membershipId: string; unitMembershipId?: string | null }>
) {
  const uniqueMembershipIds = [
    ...new Set(requested.map((recipient) => recipient.membershipId)),
  ]
  const memberships = uniqueMembershipIds.length
    ? await getDatabase()
        .select({
          membershipId: condominiumMemberships.id,
          email: user.email,
          recipientName: user.name,
        })
        .from(condominiumMemberships)
        .innerJoin(user, eq(condominiumMemberships.userId, user.id))
        .where(
          and(
            eq(condominiumMemberships.condominiumId, condominiumId),
            eq(condominiumMemberships.role, "resident"),
            isNull(condominiumMemberships.revokedAt),
            inArray(condominiumMemberships.id, uniqueMembershipIds)
          )
        )
    : []
  const membershipById = new Map(
    memberships.map((membership) => [membership.membershipId, membership])
  )

  const unitIds = [
    ...new Set(
      requested.flatMap((recipient) =>
        recipient.unitMembershipId ? [recipient.unitMembershipId] : []
      )
    ),
  ]
  const unitRows = unitIds.length
    ? await getDatabase()
        .select({
          unitMembershipId: unitMemberships.id,
          membershipId: unitMemberships.condominiumMembershipId,
          filialCode: condominiumUnits.number,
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
            inArray(unitMemberships.id, unitIds)
          )
        )
    : []
  const unitById = new Map(
    unitRows.map((unit) => [unit.unitMembershipId, unit])
  )

  const issues: PreviewIssue[] = []
  const candidates: RecipientCandidate[] = []
  for (const requestedRecipient of requested) {
    const membership = membershipById.get(requestedRecipient.membershipId)
    if (!membership) {
      issues.push({ code: "inactive_member" })
      continue
    }

    const unitMembershipId = requestedRecipient.unitMembershipId ?? null
    const unit = unitMembershipId ? unitById.get(unitMembershipId) : null
    if (unitMembershipId && unit?.membershipId !== membership.membershipId) {
      issues.push({ code: "inactive_member", email: membership.email })
      continue
    }

    candidates.push(
      toCandidate({
        membershipId: membership.membershipId,
        unitMembershipId: unit?.unitMembershipId ?? null,
        email: membership.email,
        recipientName: membership.recipientName,
        filialCode: unit?.filialCode ?? null,
      })
    )
  }

  return { candidates, issues }
}

function deduplicateCandidates(
  candidates: RecipientCandidate[],
  resolutions: MessageResolutionSnapshot,
  usedVariables: string[]
) {
  const groups = new Map<string, RecipientCandidate[]>()
  for (const candidate of candidates) {
    const email = candidate.email.trim().toLowerCase()
    const group = groups.get(email) ?? []
    group.push({ ...candidate, email })
    groups.set(email, group)
  }

  const resolutionByEmail = new Map(
    resolutions.map((resolution) => [
      resolution.email.trim().toLowerCase(),
      resolution.recipientRef,
    ])
  )
  const recipients: RecipientCandidate[] = []
  const conflicts: RecipientConflict[] = []
  const issues: PreviewIssue[] = []
  let duplicateCount = 0

  for (const [email, group] of groups) {
    if (group.length === 1) {
      recipients.push(group[0])
      if (resolutionByEmail.has(email)) {
        issues.push({ code: "invalid_resolution", email })
      }
      continue
    }

    const sameRecipientData = group.every(
      (candidate) =>
        (!usedVariables.includes("recipientName") ||
          candidate.recipientName === group[0].recipientName) &&
        (!usedVariables.includes("filialCode") ||
          candidate.filialCode === group[0].filialCode)
    )
    if (sameRecipientData) {
      const selectedRef = resolutionByEmail.get(email)
      const selected = selectedRef
        ? group.find((candidate) => candidate.recipientRef === selectedRef)
        : group[0]
      if (!selected) {
        issues.push({ code: "invalid_resolution", email })
        continue
      }
      recipients.push(selected)
      duplicateCount += group.length - 1
      continue
    }

    const selectedRef = resolutionByEmail.get(email)
    if (selectedRef) {
      const selected = group.find(
        (candidate) => candidate.recipientRef === selectedRef
      )
      if (!selected) {
        issues.push({ code: "invalid_resolution", email })
        continue
      }
      recipients.push(selected)
      duplicateCount += group.length - 1
      continue
    }

    conflicts.push({
      email,
      candidates: group.map((candidate) => ({
        recipientRef: candidate.recipientRef,
        recipientName: candidate.recipientName,
        filialCode: candidate.filialCode,
      })),
    })
  }

  for (const email of resolutionByEmail.keys()) {
    if (!groups.has(email)) issues.push({ code: "invalid_resolution", email })
  }

  return { recipients, conflicts, issues, duplicateCount }
}

function toCandidate(candidate: {
  membershipId: string
  unitMembershipId: string | null
  email: string
  recipientName: string
  filialCode: string | null
}): RecipientCandidate {
  return {
    ...candidate,
    email: candidate.email.trim().toLowerCase(),
    recipientRef: `${candidate.membershipId}:${candidate.unitMembershipId ?? "none"}`,
  }
}

function compareReferences(
  left: { membershipId: string; unitMembershipId: string | null },
  right: { membershipId: string; unitMembershipId: string | null }
) {
  const leftRef = `${left.membershipId}:${left.unitMembershipId ?? ""}`
  const rightRef = `${right.membershipId}:${right.unitMembershipId ?? ""}`
  return leftRef.localeCompare(rightRef)
}

function sampleRecipient(recipient: FrozenMessageRecipient) {
  return {
    email: recipient.email,
    recipientName: recipient.recipientName,
    filialCode: recipient.filialCode,
    subject: recipient.subject,
    body: recipient.body,
  }
}
