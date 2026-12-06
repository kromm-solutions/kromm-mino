import { useCallback, useEffect, useRef, useState } from "react"
import { LoaderCircle } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  getChecklistRun,
  markChecklistRunTask,
  type ChecklistRun,
} from "./checklists-api"
import { ChecklistRunTask } from "./checklist-run-task"

export function ChecklistRunDialog({
  open,
  onOpenChange,
  condominiumId,
  runId,
  canOperate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string | null
  runId: string | null
  canOperate: boolean
}) {
  const [run, setRun] = useState<ChecklistRun | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null)
  const [incidentTaskId, setIncidentTaskId] = useState<string | null>(null)
  const [incidentReason, setIncidentReason] = useState("")
  const requestSequence = useRef(0)

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!open || !condominiumId || !runId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const nextRun = await getChecklistRun(condominiumId, runId)
      if (requestId === requestSequence.current) setRun(nextRun)
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setError(
          cause instanceof Error ? cause.message : "No se pudo cargar la ronda."
        )
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [condominiumId, open, runId])

  useEffect(() => {
    requestSequence.current += 1
    if (!open) {
      setLoading(false)
      return
    }
    setRun(null)
    setIncidentTaskId(null)
    setIncidentReason("")
    void refresh()
    return () => {
      requestSequence.current += 1
    }
  }, [open, refresh])

  async function markTask(
    taskId: string,
    result:
      { result: "complete" } | { result: "incident"; incidentReason: string }
  ) {
    if (!condominiumId || !runId) return
    setPendingTaskId(taskId)
    setError(null)
    try {
      await markChecklistRunTask(condominiumId, runId, taskId, result)
      setIncidentTaskId(null)
      setIncidentReason("")
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el avance."
      )
    } finally {
      setPendingTaskId(null)
    }
  }

  const completeCount =
    run?.tasks.filter((task) => task.result === "complete").length ?? 0
  const incidentCount =
    run?.tasks.filter((task) => task.result === "incident").length ?? 0
  const resolvedCount = completeCount + incidentCount
  const progress = run?.tasks.length
    ? Math.round((resolvedCount / run.tasks.length) * 100)
    : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,52rem)] sm:max-w-2xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-2">
              <DialogTitle>{run?.name ?? "Ronda de checklist"}</DialogTitle>
              <DialogDescription>
                {run
                  ? `Versión ${run.version} · Iniciada ${new Date(run.run.startedAt).toLocaleString("es-CR", { dateStyle: "medium", timeStyle: "short" })}`
                  : "Consulta y registra las tareas de esta ronda."}
              </DialogDescription>
            </div>
            {run && (
              <Badge
                variant={
                  run.run.status === "completed"
                    ? "success-light"
                    : "info-light"
                }
                radius="full"
              >
                {run.run.status === "completed" ? "Completada" : "En curso"}
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-6">
          {loading && !run ? (
            <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Cargando tareas…
            </div>
          ) : run ? (
            <>
              <Frame spacing="sm">
                <FramePanel className="grid gap-3">
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-medium">Avance de la ronda</span>
                    <span className="text-muted-foreground">
                      {resolvedCount} de {run.tasks.length} tareas
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Avance de la ronda"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>{completeCount} realizadas</span>
                    <span>{incidentCount} con incidencia</span>
                    <span>{run.tasks.length - resolvedCount} pendientes</span>
                  </div>
                </FramePanel>
              </Frame>

              <ol className="grid gap-3">
                {run.tasks.map((task) => {
                  return (
                    <ChecklistRunTask
                      key={task.id}
                      task={task}
                      canOperate={canOperate}
                      pending={pendingTaskId === task.id}
                      editingIncident={incidentTaskId === task.id}
                      incidentReason={incidentReason}
                      onIncidentReasonChange={setIncidentReason}
                      onStartIncident={() => {
                        setIncidentTaskId(task.id)
                        setIncidentReason("")
                      }}
                      onCancelIncident={() => {
                        setIncidentTaskId(null)
                        setIncidentReason("")
                      }}
                      onSaveIncident={() =>
                        void markTask(task.id, {
                          result: "incident",
                          incidentReason: incidentReason.trim(),
                        })
                      }
                      onComplete={() =>
                        void markTask(task.id, { result: "complete" })
                      }
                    />
                  )
                })}
              </ol>
            </>
          ) : null}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
