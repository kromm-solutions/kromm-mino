import { LoaderCircle, Megaphone, Plus } from "lucide-react"
import { AnnouncementCard } from "./announcement-card"
import type { Announcement } from "./comunicados-api"
import {
  announcementFilterLabels,
  type AnnouncementCounts,
  type AnnouncementFilter,
} from "./comunicados-model"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"

export function AnnouncementListSection({
  announcements,
  counts,
  filter,
  canManage,
  loading,
  pendingId,
  onFilterChange,
  onCreate,
  onArchive,
  onEdit,
  onPublish,
}: {
  announcements: Announcement[]
  counts: AnnouncementCounts
  filter: AnnouncementFilter
  canManage: boolean
  loading: boolean
  pendingId: string | null
  onFilterChange: (filter: AnnouncementFilter) => void
  onCreate: () => void
  onArchive: (announcement: Announcement) => void
  onEdit: (announcement: Announcement) => void
  onPublish: (announcement: Announcement) => void
}) {
  return (
    <Frame spacing="sm" stacked>
      <FrameHeader className="flex flex-col gap-1">
        <FrameTitle>Comunicados del condominio</FrameTitle>
        <FrameDescription>
          {canManage
            ? `${counts.all} registros · ${counts.expired} vencidos · ${counts.archived} archivados`
            : `${counts.all} comunicados disponibles para la comunidad`}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-wrap gap-2">
        {(Object.keys(announcementFilterLabels) as AnnouncementFilter[])
          .filter((key) => canManage || (key !== "draft" && key !== "archived"))
          .map((key) => (
            <Button
              aria-pressed={filter === key}
              key={key}
              onClick={() => onFilterChange(key)}
              size="sm"
              variant={filter === key ? "secondary" : "outline"}
            >
              {announcementFilterLabels[key]}
              <Badge className="ml-1" radius="full" variant="outline">
                {counts[key]}
              </Badge>
            </Button>
          ))}
      </FramePanel>
      {loading ? (
        <FramePanel className="flex min-h-36 items-center justify-center text-sm text-muted-foreground">
          <LoaderCircle
            aria-hidden="true"
            className="mr-2 size-4 animate-spin"
          />
          Cargando comunicados…
        </FramePanel>
      ) : announcements.length === 0 ? (
        <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
          <IconTile>
            <Megaphone aria-hidden="true" />
          </IconTile>
          <div className="grid gap-1">
            <p className="font-medium">
              {filter === "all"
                ? "Aún no hay comunicados"
                : `No hay comunicados ${announcementFilterLabels[filter].toLocaleLowerCase("es")}`}
            </p>
            <p className="text-sm text-muted-foreground">
              {canManage
                ? "Crea un borrador o publica un aviso para la comunidad."
                : "Los avisos publicados aparecerán aquí."}
            </p>
          </div>
          {canManage && filter === "all" && (
            <Button onClick={onCreate} size="sm">
              <Plus aria-hidden="true" />
              Nuevo comunicado
            </Button>
          )}
        </FramePanel>
      ) : (
        announcements.map((announcement) => (
          <AnnouncementCard
            announcement={announcement}
            canManage={canManage}
            key={announcement.id}
            onArchive={() => onArchive(announcement)}
            onEdit={() => onEdit(announcement)}
            onPublish={() => onPublish(announcement)}
            pending={pendingId === announcement.id}
          />
        ))
      )}
    </Frame>
  )
}
