import {
  AlertTriangle,
  Check,
  CircleCheck,
  CircleDashed,
  LoaderCircle,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { ChecklistRun } from "../services/checklists-api"

type ChecklistTask = ChecklistRun["tasks"][number]

export function ChecklistRunTask({
  task,
  canOperate,
  pending,
  editingIncident,
  incidentReason,
  onIncidentReasonChange,
  onStartIncident,
  onCancelIncident,
  onSaveIncident,
  onComplete,
}: {
  task: ChecklistTask
  canOperate: boolean
  pending: boolean
  editingIncident: boolean
  incidentReason: string
  onIncidentReasonChange: (reason: string) => void
  onStartIncident: () => void
  onCancelIncident: () => void
  onSaveIncident: () => void
  onComplete: () => void
}) {
  const unresolved = task.result === "unmarked"

  return (
    <li>
      <Frame spacing="xs">
        <FramePanel className="grid gap-3">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            >
              {task.result === "complete" ? (
                <CircleCheck className="size-5 text-success" />
              ) : task.result === "incident" ? (
                <AlertTriangle className="size-5 text-warning" />
              ) : (
                <CircleDashed className="size-5" />
              )}
            </span>
            <div className="grid min-w-0 flex-1 gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">
                  {task.position}. {task.title}
                </h3>
                {task.result === "complete" && (
                  <Badge variant="success-light" radius="full">
                    Realizada
                  </Badge>
                )}
                {task.result === "incident" && (
                  <Badge variant="warning-light" radius="full">
                    Incidencia
                  </Badge>
                )}
              </div>
              {task.instructions && (
                <p className="text-sm text-muted-foreground">
                  {task.instructions}
                </p>
              )}
              {task.incidentReason && (
                <p className="mt-1 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
                  {task.incidentReason}
                </p>
              )}
            </div>
          </div>

          {unresolved &&
            canOperate &&
            (editingIncident ? (
              <div className="grid gap-2 pl-8">
                <label
                  htmlFor={`incident-${task.id}`}
                  className="text-sm font-medium"
                >
                  Describe la incidencia
                </label>
                <Textarea
                  id={`incident-${task.id}`}
                  value={incidentReason}
                  onChange={(event) =>
                    onIncidentReasonChange(event.target.value)
                  }
                  maxLength={2000}
                  rows={3}
                  autoFocus
                  placeholder="Indica qué ocurrió y dónde."
                />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancelIncident}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!incidentReason.trim() || pending}
                    onClick={onSaveIncident}
                  >
                    {pending && <LoaderCircle className="animate-spin" />}
                    Guardar incidencia
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2 pl-8">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={onStartIncident}
                >
                  <AlertTriangle aria-hidden="true" />
                  Reportar incidencia
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={pending}
                  onClick={onComplete}
                >
                  {pending ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Check aria-hidden="true" />
                  )}
                  Marcar realizada
                </Button>
              </div>
            ))}
        </FramePanel>
      </Frame>
    </li>
  )
}
