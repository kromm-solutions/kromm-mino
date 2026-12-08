import { and, desc, eq, gt, isNull, lte, or } from "drizzle-orm"
import type { SQL } from "drizzle-orm"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { getDatabase } from "@server/db"
import { announcements } from "@server/db/schema/announcements"
import type {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from "./validation"

export async function listAnnouncements(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null

  const query = getDatabase().select().from(announcements)
  const rows =
    membership.role === "resident"
      ? await query
          .where(visibleAnnouncementFilter(condominiumId, new Date()))
          .orderBy(
            desc(announcements.publishedAt),
            desc(announcements.createdAt)
          )
          .limit(100)
      : await query
          .where(eq(announcements.condominiumId, condominiumId))
          .orderBy(desc(announcements.createdAt))
          .limit(100)

  return rows
}

export async function getAnnouncement(
  condominiumId: string,
  announcementId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return null

  const filters = [
    eq(announcements.id, announcementId),
    eq(announcements.condominiumId, condominiumId),
  ]
  if (membership.role === "resident") {
    filters.push(...visibleAnnouncementConditions(new Date()))
  }

  const announcement = await getDatabase()
    .select()
    .from(announcements)
    .where(and(...filters))
    .limit(1)
    .then((rows) => rows.at(0) ?? null)

  return announcement
}

export async function createAnnouncement(
  condominiumId: string,
  userId: string,
  input: CreateAnnouncementInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role === "resident") return { kind: "forbidden" as const }

  const now = new Date()
  const publishedAt =
    input.publishedAt ?? (input.status === "published" ? now : null)
  const expiresAt = input.expiresAt ?? null
  if (expiresAt && publishedAt && expiresAt <= publishedAt) {
    return { kind: "invalid-schedule" as const }
  }

  const [announcement] = await getDatabase()
    .insert(announcements)
    .values({
      condominiumId,
      authorUserId: userId,
      title: input.title,
      body: input.body,
      status: input.status,
      publishedAt,
      expiresAt,
    })
    .returning()

  return { kind: "ok" as const, announcement }
}

export async function updateAnnouncement(
  condominiumId: string,
  announcementId: string,
  userId: string,
  input: UpdateAnnouncementInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role === "resident") return { kind: "forbidden" as const }

  const current = await getDatabase()
    .select()
    .from(announcements)
    .where(
      and(
        eq(announcements.id, announcementId),
        eq(announcements.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!current) return { kind: "not-found" as const }
  if (current.status === "archived")
    return { kind: "already-archived" as const }

  const status = input.status ?? current.status
  const now = new Date()
  const publishedAt =
    status === "draft"
      ? null
      : (input.publishedAt ?? current.publishedAt ?? now)
  const expiresAt =
    input.expiresAt === undefined ? current.expiresAt : input.expiresAt
  if (expiresAt && publishedAt && expiresAt <= publishedAt) {
    return { kind: "invalid-schedule" as const }
  }

  const changes: Partial<typeof announcements.$inferInsert> = {
    status,
    publishedAt,
    expiresAt,
    updatedAt: now,
  }
  if (input.title !== undefined) changes.title = input.title
  if (input.body !== undefined) changes.body = input.body
  if (status === "archived") changes.archivedAt = now

  const announcement = await getDatabase()
    .update(announcements)
    .set(changes)
    .where(
      and(
        eq(announcements.id, announcementId),
        eq(announcements.condominiumId, condominiumId)
      )
    )
    .returning()
    .then((rows) => rows.at(0))

  return announcement
    ? { kind: "ok" as const, announcement }
    : { kind: "not-found" as const }
}

function visibleAnnouncementFilter(condominiumId: string, now: Date) {
  return and(
    eq(announcements.condominiumId, condominiumId),
    ...visibleAnnouncementConditions(now)
  )
}

function visibleAnnouncementConditions(now: Date): SQL[] {
  return [
    eq(announcements.status, "published"),
    lte(announcements.publishedAt, now),
    or(isNull(announcements.expiresAt), gt(announcements.expiresAt, now))!,
  ]
}
