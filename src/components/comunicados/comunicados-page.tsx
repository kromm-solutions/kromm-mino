import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { LoaderCircle, Megaphone, Plus, RefreshCw } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { getAnnouncementViewStatus } from "./announcement-card"
import { AnnouncementArchiveDialog } from "./announcement-archive-dialog"
import { AnnouncementFormDialog } from "./announcement-form-dialog"
import { AnnouncementListSection } from "./announcement-list-section"
import { AnnouncementSummary } from "./announcement-summary"
import {
  type Announcement,
  listAnnouncements,
  updateAnnouncement,
} from "./comunicados-api"
import {
  type AnnouncementCounts,
  type AnnouncementFilter,
} from "./comunicados-model"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"

export function ComunicadosPage() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
  } = useCondominium()
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<AnnouncementFilter>("all")
  const [formOpen, setFormOpen] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<Announcement | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<Announcement | null>(null)
  const [now, setNow] = useState(Date.now())
  const requestSequence = useRef(0)
  const canManage = activeCondominium?.role !== "resident"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId) {
      setAnnouncements([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const nextAnnouncements = await listAnnouncements(activeCondominiumId)
      if (requestId === requestSequence.current) {
        setAnnouncements(nextAnnouncements)
        setNow(Date.now())
      }
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setAnnouncements([])
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar los comunicados."
        )
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId])

  useEffect(() => {
    setFilter("all")
    void refresh()
  }, [activeCondominiumId, refresh])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const visibleAnnouncements = useMemo(
    () =>
      announcements.filter(
        (announcement) =>
          filter === "all" ||
          getAnnouncementViewStatus(announcement, now) === filter
      ),
    [announcements, filter, now]
  )

  const counts = useMemo(() => {
    const result: AnnouncementCounts = {
      all: announcements.length,
      draft: 0,
      scheduled: 0,
      published: 0,
      expired: 0,
      archived: 0,
    }
    for (const announcement of announcements) {
      const status = getAnnouncementViewStatus(announcement, now)
      result[status] += 1
    }
    return result
  }, [announcements, now])

  function startCreate() {
    setEditingAnnouncement(null)
    setFormOpen(true)
  }

  function startEdit(announcement: Announcement) {
    setEditingAnnouncement(announcement)
    setFormOpen(true)
  }

  async function publishDraft(announcement: Announcement) {
    if (!activeCondominiumId) return
    setPendingId(announcement.id)
    setError(null)
    try {
      await updateAnnouncement(activeCondominiumId, announcement.id, {
        status: "published",
      })
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo publicar el comunicado."
      )
    } finally {
      setPendingId(null)
    }
  }

  async function archiveAnnouncement() {
    if (!activeCondominiumId || !archiveTarget) return
    const announcement = archiveTarget
    setPendingId(announcement.id)
    setError(null)
    try {
      await updateAnnouncement(activeCondominiumId, announcement.id, {
        status: "archived",
      })
      await refresh()
      setArchiveTarget(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo archivar el comunicado."
      )
    } finally {
      setPendingId(null)
    }
  }

  if (condominiumsLoading) {
    return (
      <div className="mx-auto flex min-h-48 w-full max-w-6xl items-center justify-center p-6 text-sm text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" />
        Cargando el espacio de trabajo…
      </div>
    )
  }

  if (!activeCondominiumId || !activeCondominium) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <Megaphone aria-hidden="true" />
            </IconTile>
            <FrameTitle>Selecciona un condominio</FrameTitle>
            <FrameDescription>
              Elige un condominio para consultar sus comunicados.
            </FrameDescription>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Comunicados</h1>
          <p className="text-sm text-muted-foreground">
            Avisos para las personas de {activeCondominium.name}.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            disabled={loading}
            onClick={() => void refresh()}
            size="sm"
            variant="outline"
          >
            {loading ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            <span className="sr-only sm:not-sr-only">Actualizar</span>
          </Button>
          {canManage && (
            <Button onClick={startCreate}>
              <Plus aria-hidden="true" />
              Nuevo comunicado
            </Button>
          )}
        </div>
      </header>

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <AnnouncementSummary counts={counts} />

      <AnnouncementListSection
        announcements={visibleAnnouncements}
        canManage={canManage}
        counts={counts}
        filter={filter}
        loading={loading}
        onArchive={setArchiveTarget}
        onCreate={startCreate}
        onEdit={startEdit}
        onFilterChange={setFilter}
        onPublish={(announcement) => void publishDraft(announcement)}
        pendingId={pendingId}
      />

      {activeCondominiumId && (
        <>
          <AnnouncementFormDialog
            announcement={editingAnnouncement}
            condominiumId={activeCondominiumId}
            onOpenChange={(open) => {
              setFormOpen(open)
              if (!open) setEditingAnnouncement(null)
            }}
            onSaved={refresh}
            open={formOpen}
          />
          <AnnouncementArchiveDialog
            announcement={archiveTarget}
            onConfirm={() => void archiveAnnouncement()}
            onOpenChange={(open) => {
              if (!open) setArchiveTarget(null)
            }}
            pending={pendingId !== null}
          />
        </>
      )}
    </div>
  )
}
