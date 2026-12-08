import { Archive, CalendarClock, Megaphone, Pencil, Send } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import type { Announcement } from "./comunicados-api"

export type AnnouncementViewStatus =
  "draft" | "scheduled" | "published" | "expired" | "archived"

export function getAnnouncementViewStatus(
  announcement: Announcement,
  now = Date.now()
): AnnouncementViewStatus {
  if (announcement.status === "archived") return "archived"
  if (announcement.status === "draft") return "draft"
  if (announcement.publishedAt && Date.parse(announcement.publishedAt) > now) {
    return "scheduled"
  }
  if (announcement.expiresAt && Date.parse(announcement.expiresAt) <= now) {
    return "expired"
  }
  return "published"
}

const statusLabels: Record<AnnouncementViewStatus, string> = {
  draft: "Borrador",
  scheduled: "Programado",
  published: "Publicado",
  expired: "Vencido",
  archived: "Archivado",
}

export function AnnouncementCard({
  announcement,
  canManage,
  onEdit,
  onPublish,
  onArchive,
  pending,
}: {
  announcement: Announcement
  canManage: boolean
  onEdit: () => void
  onPublish: () => void
  onArchive: () => void
  pending: boolean
}) {
  const status = getAnnouncementViewStatus(announcement)
  const badgeVariant = {
    draft: "warning-light",
    scheduled: "info-light",
    published: "success-light",
    expired: "outline",
    archived: "secondary",
  } as const
  const timestamp =
    status === "archived"
      ? announcement.archivedAt
      : status === "draft"
        ? announcement.createdAt
        : announcement.publishedAt

  return (
    <FramePanel className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <article className="flex min-w-0 gap-3">
        <IconTile className="text-primary" variant="soft">
          {status === "scheduled" ? (
            <CalendarClock aria-hidden="true" />
          ) : (
            <Megaphone aria-hidden="true" />
          )}
        </IconTile>
        <div className="grid min-w-0 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{announcement.title}</h3>
            <Badge radius="full" variant={badgeVariant[status]}>
              {statusLabels[status]}
            </Badge>
          </div>
          <p className="line-clamp-4 text-sm whitespace-pre-wrap text-muted-foreground">
            {announcement.body}
          </p>
          <p className="text-xs text-muted-foreground">
            {timestamp
              ? `${
                  status === "scheduled"
                    ? "Se publica"
                    : status === "draft"
                      ? "Creado"
                      : status === "archived"
                        ? "Archivado"
                        : "Publicado"
                }: ${formatDate(timestamp)}`
              : "Sin fecha de publicación"}
            {announcement.expiresAt && status !== "archived" && (
              <> · Vence {formatDate(announcement.expiresAt)}</>
            )}
          </p>
        </div>
      </article>
      {canManage && status !== "archived" && (
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          <Button
            disabled={pending}
            onClick={onEdit}
            size="sm"
            variant="outline"
          >
            <Pencil aria-hidden="true" />
            Editar
          </Button>
          {status === "draft" && (
            <Button
              disabled={pending}
              onClick={onPublish}
              size="sm"
              variant="secondary"
            >
              <Send aria-hidden="true" />
              Publicar
            </Button>
          )}
          <Button
            disabled={pending}
            onClick={onArchive}
            size="sm"
            variant="ghost"
          >
            <Archive aria-hidden="true" />
            Archivar
          </Button>
        </div>
      )}
    </FramePanel>
  )
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}
