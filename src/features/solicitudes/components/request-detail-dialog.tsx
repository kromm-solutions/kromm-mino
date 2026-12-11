import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { CircleAlert, LoaderCircle, MessageSquare, Send } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import type { CondominiumMember } from "@/features/miembros/services/miembros-api"
import { RequestActivitySection } from "./request-activity-section"
import {
  formatRequestDate,
  statusLabels,
  statusVariants,
} from "../types/solicitudes-model"
import {
  addRequestComment,
  listRequestActivity,
  updateRequest,
  type RequestActivity,
  type RequestCategory,
  type RequestStatus,
  type ServiceRequest,
} from "../services/solicitudes-api"

const transitions: Record<RequestStatus, RequestStatus[]> = {
  new: ["in_progress", "closed"],
  in_progress: ["new", "resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: ["in_progress"],
}

export function RequestDetailDialog({
  open,
  onOpenChange,
  condominiumId,
  request,
  category,
  unitLabel,
  members,
  canManage,
  resident,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  request: ServiceRequest | null
  category: RequestCategory | null
  unitLabel: string | null
  members: CondominiumMember[]
  canManage: boolean
  resident: boolean
  onSaved: () => Promise<void>
}) {
  const [activity, setActivity] = useState<RequestActivity[]>([])
  const [loading, setLoading] = useState(false)
  const [activityError, setActivityError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nextStatus, setNextStatus] = useState("")
  const [assigneeId, setAssigneeId] = useState("")
  const activityRequestSequence = useRef(0)

  const refreshActivity = useCallback(async () => {
    if (!request) return
    const requestSequence = ++activityRequestSequence.current
    setLoading(true)
    setActivityError(null)
    try {
      const nextActivity = await listRequestActivity(condominiumId, request.id)
      if (activityRequestSequence.current === requestSequence) {
        setActivity(nextActivity)
      }
    } catch (cause) {
      if (activityRequestSequence.current === requestSequence) {
        setActivityError(
          cause instanceof Error
            ? cause.message
            : "No se pudo cargar la actividad."
        )
      }
    } finally {
      if (activityRequestSequence.current === requestSequence) {
        setLoading(false)
      }
    }
  }, [condominiumId, request])

  useEffect(() => {
    if (!open || !request) {
      activityRequestSequence.current += 1
      setActivity([])
      setLoading(false)
      setActivityError(null)
      return
    }
    setNextStatus("")
    setAssigneeId(request.assigneeMembershipId ?? "")
    setActivity([])
    void refreshActivity()
    return () => {
      activityRequestSequence.current += 1
    }
  }, [open, refreshActivity, request])

  const eligibleMembers = members.filter((member) => {
    if (!category) return false
    if (category.group === "finance")
      return ["owner", "manager", "finance"].includes(member.role)
    if (category.group === "security")
      return ["owner", "manager", "security"].includes(member.role)
    if (category.group === "all")
      return ["owner", "manager", "finance", "security"].includes(member.role)
    return ["owner", "manager"].includes(member.role)
  })
  const currentAssigneeId = request?.assigneeMembershipId ?? ""
  const assignmentChanged = canManage && assigneeId !== currentAssigneeId
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!request) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const note = String(form.get("note") ?? "").trim()
    if (resident && !note) {
      setError("Escribe un comentario antes de enviarlo.")
      return
    }
    if (!resident && !nextStatus && !assignmentChanged && !note) {
      setError("Agrega un comentario o selecciona un cambio.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (resident) {
        await addRequestComment(condominiumId, request.id, note)
      } else {
        await updateRequest(condominiumId, request.id, {
          ...(nextStatus ? { status: nextStatus as RequestStatus } : {}),
          ...(assignmentChanged
            ? {
                assigneeEmail:
                  eligibleMembers.find((member) => member.id === assigneeId)
                    ?.email ?? null,
              }
            : {}),
          ...(note ? { note } : {}),
        })
      }
      formElement.reset()
      setNextStatus("")
      await Promise.all([refreshActivity(), onSaved()])
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar la solicitud."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto p-6 sm:max-w-xl"
      >
        <SheetHeader className="p-0 pr-8">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="mr-1">
              {request?.title ?? "Solicitud"}
            </SheetTitle>
            {request && (
              <Badge variant={statusVariants[request.status]} radius="full">
                {statusLabels[request.status]}
              </Badge>
            )}
          </div>
          <SheetDescription>
            {category?.name ?? "Solicitud"}
            {unitLabel ? ` · ${unitLabel}` : ""}
            {request ? ` · Creada ${formatRequestDate(request.createdAt)}` : ""}
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-5">
          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">Descripción</h3>
            <p className="text-sm leading-6 whitespace-pre-wrap text-muted-foreground">
              {request?.description}
            </p>
          </section>

          <RequestActivitySection
            activity={activity}
            loading={loading}
            error={activityError}
          />

          {request && (
            <form className="grid gap-3 border-t pt-4" onSubmit={submit}>
              {error && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-sm text-destructive"
                >
                  <CircleAlert aria-hidden="true" className="size-4" />
                  {error}
                </p>
              )}
              {!resident && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-medium">
                    Estado
                    <Select
                      value={nextStatus || null}
                      onValueChange={(value) =>
                        setNextStatus(String(value ?? ""))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={`Sin cambio · ${statusLabels[request.status]}`}
                        >
                          {(value: string | null) =>
                            value
                              ? statusLabels[value as RequestStatus]
                              : `Sin cambio · ${statusLabels[request.status]}`
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {transitions[request.status].map((status) => (
                          <SelectItem key={status} value={status}>
                            {statusLabels[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                  {canManage && (
                    <label className="grid gap-1.5 text-sm font-medium">
                      Responsable
                      <Select
                        value={assigneeId || null}
                        onValueChange={(value) =>
                          setAssigneeId(String(value ?? ""))
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Sin asignar">
                            {(value: string | null) => {
                              if (!value) return "Sin asignar"
                              const member = eligibleMembers.find(
                                (entry) => entry.id === value
                              )
                              return member
                                ? `${member.name} · ${member.email}`
                                : value
                            }}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {eligibleMembers.map((member) => (
                            <SelectItem key={member.id} value={member.id}>
                              {member.name} · {member.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>
                  )}
                </div>
              )}
              <label className="grid gap-1.5 text-sm font-medium">
                {resident ? "Agregar comentario" : "Nota interna · Opcional"}
                <Textarea
                  name="note"
                  maxLength={resident ? 2000 : 1000}
                  rows={3}
                  required={resident}
                  placeholder={
                    resident
                      ? "Escribe una actualización o responde al equipo."
                      : "Agrega contexto para el equipo que atiende el caso."
                  }
                />
              </label>
              <SheetFooter className="mt-2 flex-row justify-end gap-2 p-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={saving}
                >
                  Cerrar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : resident ? (
                    <MessageSquare aria-hidden="true" />
                  ) : (
                    <Send aria-hidden="true" />
                  )}
                  {resident ? "Enviar comentario" : "Guardar cambios"}
                </Button>
              </SheetFooter>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

