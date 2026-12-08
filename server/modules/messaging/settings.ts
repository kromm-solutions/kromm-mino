import { eq } from "drizzle-orm"
import { getDatabase } from "@server/db"
import { condominiumMailSettings } from "@server/db/schema/messaging"
import { getMessagingAccess } from "./access"
import { createMailProviderAdapter } from "./provider"
import type { CreateMailSettingsInput } from "./validation"

function publicSettings(
  settings: typeof condominiumMailSettings.$inferSelect | undefined
) {
  if (!settings) return null
  const { credentialReference, ...publicFields } = settings
  return {
    ...publicFields,
    credentialConfigured: Boolean(credentialReference),
    providerAvailability: "unconfigured" as const,
  }
}

export async function getMailSettings(condominiumId: string, userId: string) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const settings = await getDatabase()
    .select()
    .from(condominiumMailSettings)
    .where(eq(condominiumMailSettings.condominiumId, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))

  return {
    kind: "ok" as const,
    settings: publicSettings(settings),
  }
}

export async function saveMailSettings(
  condominiumId: string,
  userId: string,
  input: CreateMailSettingsInput
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const current = await getDatabase()
    .select()
    .from(condominiumMailSettings)
    .where(eq(condominiumMailSettings.condominiumId, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))

  const values = {
    condominiumId,
    provider: input.provider,
    fromName: input.fromName,
    fromEmail: input.fromEmail.toLowerCase(),
    host: input.host ?? null,
    port: input.port ?? null,
    encryption: input.encryption,
    username: input.username ?? null,
    credentialReference:
      input.credentialReference === undefined
        ? (current?.credentialReference ?? null)
        : input.credentialReference,
    createdByUserId: userId,
    updatedAt: new Date(),
  }

  const [settings] = current
    ? await getDatabase()
        .update(condominiumMailSettings)
        .set({
          provider: values.provider,
          fromName: values.fromName,
          fromEmail: values.fromEmail,
          host: values.host,
          port: values.port,
          encryption: values.encryption,
          username: values.username,
          credentialReference: values.credentialReference,
          updatedAt: values.updatedAt,
        })
        .where(eq(condominiumMailSettings.id, current.id))
        .returning()
    : await getDatabase()
        .insert(condominiumMailSettings)
        .values(values)
        .returning()

  return {
    kind: "ok" as const,
    settings: publicSettings(settings),
  }
}

export async function checkMailSettingsConnection(
  condominiumId: string,
  userId: string
) {
  const access = await getMessagingAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const settings = await getDatabase()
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
  const result = await provider.checkConnection(configuration)

  return {
    kind: "ok" as const,
    result,
  }
}
