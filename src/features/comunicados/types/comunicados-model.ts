export type AnnouncementFilter =
  "all" | "draft" | "scheduled" | "published" | "expired" | "archived"

export const announcementFilterLabels: Record<AnnouncementFilter, string> = {
  all: "Todos",
  draft: "Borradores",
  scheduled: "Programados",
  published: "Publicados",
  expired: "Vencidos",
  archived: "Archivados",
}

export type AnnouncementCounts = Record<AnnouncementFilter, number>
