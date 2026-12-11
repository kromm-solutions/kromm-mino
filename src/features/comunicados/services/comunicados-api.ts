export type AnnouncementStatus = "draft" | "published" | "archived"

export type Announcement = {
  id: string
  condominiumId: string
  authorUserId: string
  title: string
  body: string
  status: AnnouncementStatus
  publishedAt: string | null
  expiresAt: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export type AnnouncementInput = {
  title: string
  body: string
  status: "draft" | "published"
  publishedAt: string | null
  expiresAt: string | null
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

function path(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}/announcements`
}

export function listAnnouncements(condominiumId: string) {
  return request<Announcement[]>(path(condominiumId))
}

export function createAnnouncement(
  condominiumId: string,
  input: AnnouncementInput
) {
  return request<Announcement>(path(condominiumId), {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateAnnouncement(
  condominiumId: string,
  announcementId: string,
  input: Partial<AnnouncementInput> | { status: "archived" }
) {
  return request<Announcement>(
    `${path(condominiumId)}/${encodeURIComponent(announcementId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}
