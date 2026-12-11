import { useCallback, useEffect, useState } from "react"
import { LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  ParkingAssignment,
  ParkingDirectorySpace,
  ParkingUnit,
} from "../services/parking-api"
import {
  createParkingAssignment,
  listParkingAssignments,
} from "../services/parking-api"

function localDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function ParkingAssignmentDialog({
  condominiumId,
  space,
  units,
  open,
  onOpenChange,
  onSaved,
}: {
  condominiumId: string
  space: ParkingDirectorySpace
  units: ParkingUnit[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [assignments, setAssignments] = useState<ParkingAssignment[]>([])
  const [filialId, setFilialId] = useState("")
  const [startsAt, setStartsAt] = useState(() => localDateTimeValue(new Date()))
  const [endsAt, setEndsAt] = useState("")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setAssignments(await listParkingAssignments(condominiumId, space.id))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo consultar el historial."
      )
    } finally {
      setLoading(false)
    }
  }, [condominiumId, space.id])

  useEffect(() => {
    if (!open) return
    setFilialId("")
    setStartsAt(localDateTimeValue(new Date()))
    setEndsAt("")
    void refresh()
  }, [open, refresh])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createParkingAssignment(condominiumId, space.id, {
        filialId,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      })
      await Promise.all([refresh(), onSaved()])
      setFilialId("")
      setStartsAt(localDateTimeValue(new Date()))
      setEndsAt("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo asignar el espacio."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(84vh,48rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Asignación del espacio {space.code}</DialogTitle>
          <DialogDescription>
            {space.building}. El historial conserva cada período asignado.
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-3 rounded-lg border p-3" onSubmit={submit}>
          <h3 className="text-sm font-medium">Nueva asignación</h3>
          <label className="grid gap-1.5 text-sm font-medium">
            Filial
            <Select
              onValueChange={(value) => setFilialId(String(value ?? ""))}
              required
              value={filialId || null}
            >
              <SelectTrigger className="w-full" size="sm">
                <SelectValue placeholder="Selecciona una filial">
                  {(value: string | null) => {
                    if (!value) return "Selecciona una filial"
                    const unit = units.find((entry) => entry.id === value)
                    return unit
                      ? `${unit.building} · ${unit.number} (${unit.code})`
                      : value
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {units.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.building} · {unit.number} ({unit.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Inicia
              <Input
                onChange={(event) => setStartsAt(event.target.value)}
                required
                type="datetime-local"
                value={startsAt}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Finaliza (opcional)
              <Input
                min={startsAt}
                onChange={(event) => setEndsAt(event.target.value)}
                type="datetime-local"
                value={endsAt}
              />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Deja el final vacío para mantener la asignación vigente hasta que
            registres otra.
          </p>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter className="-mx-3 -mb-3">
            <Button disabled={saving || units.length === 0} type="submit">
              {saving && <LoaderCircle className="animate-spin" />}
              Asignar espacio
            </Button>
          </DialogFooter>
        </form>

        <section className="grid gap-3" aria-labelledby="parking-history-title">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium" id="parking-history-title">
              Historial
            </h3>
            {loading && (
              <LoaderCircle
                aria-label="Cargando historial"
                className="size-4 animate-spin text-muted-foreground"
              />
            )}
          </div>
          {assignments.length > 0 ? (
            <ol className="grid gap-2">
              {assignments.map((assignment) => (
                <li
                  className="grid gap-1 rounded-lg border p-3 text-sm"
                  key={assignment.id}
                >
                  <span className="font-medium">
                    {assignment.filialBuilding} · {assignment.filialNumber}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(assignment.startsAt)} —{" "}
                    {assignment.endsAt
                      ? formatDate(assignment.endsAt)
                      : "Vigente"}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            !loading && (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                Este espacio aún no tiene asignaciones registradas.
              </p>
            )
          )}
          {error && assignments.length === 0 && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </section>
      </DialogContent>
    </Dialog>
  )
}
