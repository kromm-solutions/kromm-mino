import { and, eq } from "drizzle-orm"
import { randomUUID } from "node:crypto"
import { getDatabase } from "@server/db"
import { messageTemplateVersions } from "@server/db/schema/messaging"
import { getMessagingAccess } from "./access"
import type { CreateTemplateInput, UpdateTemplateInput } from "./validation"

export async function listMessageTemplates(
  condominiumId: string,
  userId: string
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return {
    kind: "ok" as const,
    templates: await getDatabase()
      .select({
        id: messageTemplateVersions.id,
        templateKey: messageTemplateVersions.templateKey,
        name: messageTemplateVersions.name,
        version: messageTemplateVersions.version,
        subject: messageTemplateVersions.subject,
        body: messageTemplateVersions.body,
        status: messageTemplateVersions.status,
        createdAt: messageTemplateVersions.createdAt,
      })
      .from(messageTemplateVersions)
      .where(
        and(
          eq(messageTemplateVersions.condominiumId, condominiumId),
          eq(messageTemplateVersions.isCurrent, true)
        )
      )
      .orderBy(messageTemplateVersions.createdAt),
  }
}

export async function createMessageTemplate(
  condominiumId: string,
  userId: string,
  input: CreateTemplateInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const [template] = await getDatabase()
    .insert(messageTemplateVersions)
    .values({
      templateKey: randomUUID(),
      condominiumId,
      name: input.name,
      version: 1,
      subject: input.subject,
      body: input.body,
      status: "active",
      isCurrent: true,
      createdByUserId: userId,
    })
    .returning()

  return { kind: "ok" as const, template }
}

export async function updateMessageTemplate(
  condominiumId: string,
  userId: string,
  input: UpdateTemplateInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  return getDatabase().transaction(async (transaction) => {
    const current = await transaction
      .select()
      .from(messageTemplateVersions)
      .where(
        and(
          eq(messageTemplateVersions.condominiumId, condominiumId),
          eq(messageTemplateVersions.templateKey, input.templateKey),
          eq(messageTemplateVersions.isCurrent, true)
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

    await transaction
      .update(messageTemplateVersions)
      .set({ isCurrent: false })
      .where(eq(messageTemplateVersions.id, current.id))

    const [template] = await transaction
      .insert(messageTemplateVersions)
      .values({
        templateKey: current.templateKey,
        condominiumId,
        name: input.name ?? current.name,
        version: current.version + 1,
        subject: input.subject ?? current.subject,
        body: input.body ?? current.body,
        status: input.status ?? current.status,
        isCurrent: true,
        createdByUserId: userId,
      })
      .returning()

    return { kind: "ok" as const, template }
  })
}
