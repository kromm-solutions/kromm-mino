import { Archive, CalendarClock, Megaphone, Pencil, Send } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import type { Announcement } from "../services/comunicados-api"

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
    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20">
      <article className="flex min-w-0 gap-3">
        <IconTile className="text-primary" variant="soft">
          {status === "scheduled" ? (
            <CalendarClock aria-hidden="true" />
          ) : (
            <Megaphone aria-hidden="true" />
          )}
        </IconTile>
        <div className="grid min-w-0 flex-1 gap-2">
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
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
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
    </div>
  )
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}
