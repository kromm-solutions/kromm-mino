import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Megaphone, Plus } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { PageEmpty } from "@/components/app-shell/page-empty"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import { getAnnouncementViewStatus } from "./announcement-card"
import { AnnouncementArchiveDialog } from "./announcement-archive-dialog"
import { AnnouncementFormDialog } from "./announcement-form-dialog"
import { AnnouncementListSection } from "./announcement-list-section"
import { AnnouncementSummary } from "./announcement-summary"
import {
  type Announcement,
  listAnnouncements,
  updateAnnouncement,
} from "../services/comunicados-api"
import {
  type AnnouncementCounts,
  type AnnouncementFilter,
} from "../types/comunicados-model"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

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
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!activeCondominiumId || !activeCondominium) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Megaphone />
            </IconTile>
            <EmptyTitle>Selecciona un condominio</EmptyTitle>
            <EmptyDescription>
              Elige un condominio para consultar sus comunicados.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Comunicados</PageHeaderTitle>
          <PageHeaderDescription>
            Avisos para las personas de {activeCondominium.name}.
          </PageHeaderDescription>
        </PageHeaderContent>
        {canManage && (
          <PageHeaderActions>
            <Button onClick={startCreate}>
              <Plus aria-hidden="true" />
              Nuevo comunicado
            </Button>
          </PageHeaderActions>
        )}
      </PageHeader>

      {error && <PageNotice role="alert">{error}</PageNotice>}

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
    </PageLayout>
  )
}
