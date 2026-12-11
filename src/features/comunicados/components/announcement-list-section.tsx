import { LoaderCircle, Megaphone, Plus } from "lucide-react"
import { AnnouncementCard } from "./announcement-card"
import type { Announcement } from "../services/comunicados-api"
import {
  announcementFilterLabels,
  type AnnouncementCounts,
  type AnnouncementFilter,
} from "../types/comunicados-model"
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
  const recordLabel = counts.all === 1 ? "registro" : "registros"
  const expiredLabel = counts.expired === 1 ? "vencido" : "vencidos"
  const archivedLabel = counts.archived === 1 ? "archivado" : "archivados"
  const availableLabel =
    counts.all === 1 ? "comunicado disponible" : "comunicados disponibles"

  return (
    <Frame spacing="sm" stacked>
      <FrameHeader className="flex flex-col gap-1">
        <FrameTitle>Comunicados del condominio</FrameTitle>
        <FrameDescription>
          {canManage
            ? `${counts.all} ${recordLabel} · ${counts.expired} ${expiredLabel} · ${counts.archived} ${archivedLabel}`
            : `${counts.all} ${availableLabel} para la comunidad`}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-wrap items-center gap-1">
        {(Object.keys(announcementFilterLabels) as AnnouncementFilter[])
          .filter((key) => canManage || (key !== "draft" && key !== "archived"))
          .map((key) => (
            <Button
              aria-pressed={filter === key}
              key={key}
              onClick={() => onFilterChange(key)}
              size="sm"
              variant={filter === key ? "secondary" : "ghost"}
            >
              {announcementFilterLabels[key]}
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {counts[key]}
              </span>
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
        <FramePanel
          className={
            announcements.length === 1
              ? "grid grid-cols-1 gap-4"
              : "grid gap-4 md:grid-cols-2"
          }
        >
          {announcements.map((announcement) => (
            <AnnouncementCard
              announcement={announcement}
              canManage={canManage}
              key={announcement.id}
              onArchive={() => onArchive(announcement)}
              onEdit={() => onEdit(announcement)}
              onPublish={() => onPublish(announcement)}
              pending={pendingId === announcement.id}
            />
          ))}
        </FramePanel>
      )}
    </Frame>
  )
}
