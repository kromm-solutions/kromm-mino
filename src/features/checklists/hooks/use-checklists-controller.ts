import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  activateDraft,
  archiveChecklist,
  createChecklist,
  createDraftVersion,
  listChecklistRuns,
  listChecklists,
  startChecklistRun,
  type Checklist,
  type ChecklistInput,
  type ChecklistRunSummary,
} from "../services/checklists-api"
import { getActiveVersion } from "../lib/checklists-formatters"

export function useChecklistsController() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
  } = useCondominium()
  const [checklists, setChecklists] = useState<Checklist[]>([])
  const [runs, setRuns] = useState<ChecklistRunSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingChecklist, setEditingChecklist] = useState<Checklist | null>(
    null
  )
  const [saving, setSaving] = useState(false)
  const [pendingChecklistId, setPendingChecklistId] = useState<string | null>(
    null
  )
  const [archiveTarget, setArchiveTarget] = useState<Checklist | null>(null)
  const [runDialogId, setRunDialogId] = useState<string | null>(null)
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false)
  const requestSequence = useRef(0)

  const role = activeCondominium?.role
  const canManage = role === "owner" || role === "manager"
  const canOperate = canManage || role === "security"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId || !canOperate) {
      setChecklists([])
      setRuns([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [nextChecklists, nextRuns] = await Promise.all([
        listChecklists(activeCondominiumId),
        listChecklistRuns(activeCondominiumId),
      ])
      if (requestId !== requestSequence.current) return
      setChecklists(nextChecklists)
      setRuns(nextRuns)
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setChecklists([])
      setRuns([])
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los checklists."
      )
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canOperate])

  useEffect(() => {
    setQuery("")
    setRunDialogId(null)
    void refresh()
  }, [activeCondominiumId, refresh])

  const visibleChecklists = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    if (!normalizedQuery) return checklists
    return checklists.filter((checklist) =>
      checklist.versions.some((version) =>
        `${version.name} ${version.description ?? ""}`
          .toLocaleLowerCase("es")
          .includes(normalizedQuery)
      )
    )
  }, [checklists, query])

  const counts = useMemo(() => {
    const active = checklists.filter((checklist) => getActiveVersion(checklist))
    return {
      lists: checklists.length,
      ready: active.length,
      tasks: active.reduce(
        (total, checklist) =>
          total + (getActiveVersion(checklist)?.tasks.length ?? 0),
        0
      ),
      inProgress: runs.filter((item) => item.run.status === "in_progress")
        .length,
    }
  }, [checklists, runs])

  function openCreate() {
    setEditingChecklist(null)
    setEditorOpen(true)
  }

  function openNewVersion(checklist: Checklist) {
    setEditingChecklist(checklist)
    setEditorOpen(true)
  }

  async function saveChecklist(input: ChecklistInput) {
    if (!activeCondominiumId) return
    setSaving(true)
    setError(null)
    try {
      if (editingChecklist) {
        await createDraftVersion(
          activeCondominiumId,
          editingChecklist.id,
          input
        )
      } else {
        await createChecklist(activeCondominiumId, input)
      }
      await refresh()
    } finally {
      setSaving(false)
    }
  }

  async function publishDraft(checklist: Checklist) {
    if (!activeCondominiumId) return
    setPendingChecklistId(checklist.id)
    setError(null)
    try {
      await activateDraft(activeCondominiumId, checklist.id)
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo activar la versión."
      )
    } finally {
      setPendingChecklistId(null)
    }
  }

  async function archiveSelectedChecklist() {
    if (!activeCondominiumId || !archiveTarget) return
    const target = archiveTarget
    setPendingChecklistId(target.id)
    setError(null)
    try {
      await archiveChecklist(activeCondominiumId, target.id)
      await refresh()
      setArchiveDialogOpen(false)
      setArchiveTarget(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo archivar el checklist."
      )
    } finally {
      setPendingChecklistId(null)
    }
  }

  async function beginRun(checklist: Checklist) {
    if (!activeCondominiumId) return
    setPendingChecklistId(checklist.id)
    setError(null)
    try {
      const { run } = await startChecklistRun(activeCondominiumId, checklist.id)
      setRunDialogId(run.id)
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo iniciar la ronda."
      )
    } finally {
      setPendingChecklistId(null)
    }
  }

  return {
    activeCondominium,
    activeCondominiumId,
    condominiumsLoading,
    checklists,
    runs,
    loading,
    error,
    query,
    setQuery,
    editorOpen,
    setEditorOpen,
    editingChecklist,
    setEditingChecklist,
    saving,
    pendingChecklistId,
    archiveTarget,
    setArchiveTarget,
    runDialogId,
    setRunDialogId,
    archiveDialogOpen,
    setArchiveDialogOpen,
    canManage,
    canOperate,
    canRead: canOperate,
    visibleChecklists,
    counts,
    refresh,
    openCreate,
    openNewVersion,
    saveChecklist,
    publishDraft,
    archiveSelectedChecklist,
    beginRun,
  }
}
