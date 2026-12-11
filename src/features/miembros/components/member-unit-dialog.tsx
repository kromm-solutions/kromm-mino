import { useCallback, useEffect, useState } from "react"
import { Building2, LoaderCircle, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Badge } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import {
  assignMemberToUnit,
  listMemberUnits,
  listUnits,
  revokeMemberFromUnit,
  type CondominiumMember,
  type MemberUnit,
  type MemberUnitAssignment,
} from "../services/miembros-api"

export function MemberUnitDialog({
  open,
  onOpenChange,
  condominiumId,
  member,
  manager,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  member: CondominiumMember | null
  manager: boolean
}) {
  const [assignments, setAssignments] = useState<MemberUnitAssignment[]>([])
  const [units, setUnits] = useState<MemberUnit[]>([])
  const [selectedUnit, setSelectedUnit] = useState("")
  const [role, setRole] = useState<MemberUnitAssignment["role"]>(
    manager ? "resident" : "owner"
  )
  const [validUntil, setValidUntil] = useState("")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!member) return
    setLoading(true)
    setError(null)
    try {
      const [nextAssignments, nextUnits] = await Promise.all([
        listMemberUnits(condominiumId, member.id),
        listUnits(condominiumId),
      ])
      setAssignments(nextAssignments)
      setUnits(nextUnits.filter((unit) => unit.status === "active"))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar las unidades."
      )
    } finally {
      setLoading(false)
    }
  }, [condominiumId, member])

  useEffect(() => {
    if (open && member) void refresh()
  }, [member, open, refresh])

  useEffect(() => {
    setRole(manager ? "resident" : "owner")
  }, [manager])

  const activeAssignments = assignments.filter(
    (assignment) =>
      !assignment.revokedAt &&
      (!assignment.validUntil ||
        new Date(assignment.validUntil).getTime() > Date.now())
  )
  const assignedUnitIds = new Set(
    activeAssignments.map((assignment) => assignment.unitId)
  )
  const availableUnits = units.filter((unit) => !assignedUnitIds.has(unit.id))

  async function createAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!member || !selectedUnit) return
    setSaving(true)
    setError(null)
    try {
      await assignMemberToUnit(condominiumId, selectedUnit, {
        email: member.email,
        role,
        ...(validUntil
          ? { validUntil: new Date(`${validUntil}T23:59:59`).toISOString() }
          : {}),
      })
      setSelectedUnit("")
      setValidUntil("")
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo asignar la unidad."
      )
    } finally {
      setSaving(false)
    }
  }

  async function revoke(assignment: MemberUnitAssignment) {
    setSaving(true)
    setError(null)
    try {
      await revokeMemberFromUnit(
        condominiumId,
        assignment.unitId,
        assignment.id
      )
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo quitar la asignación."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Unidades de {member?.name}</DialogTitle>
          <DialogDescription>
            {member?.email} · Revisa y administra sus asignaciones.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Frame spacing="sm">
            <FramePanel>
              <form
                onSubmit={createAssignment}
                className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end"
              >
                <label className="grid gap-1.5 text-sm font-medium">
                  Unidad
                  <Select
                    required
                    value={selectedUnit || null}
                    onValueChange={(value) =>
                      setSelectedUnit(String(value ?? ""))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona una unidad">
                        {(value: string | null) => {
                          if (!value) return "Selecciona una unidad"
                          const unit = availableUnits.find(
                            (entry) => entry.id === value
                          )
                          return unit
                            ? `${unit.building} · ${unit.number}`
                            : value
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {availableUnits.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.building} · {unit.number}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Relación
                  <Select
                    value={role}
                    onValueChange={(value) =>
                      setRole(value as MemberUnitAssignment["role"])
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {() => (role === "owner" ? "Propietario" : "Residente")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {!manager && (
                        <SelectItem value="owner">Propietario</SelectItem>
                      )}
                      <SelectItem value="resident">Residente</SelectItem>
                      <SelectItem value="tenant">Inquilino</SelectItem>
                    </SelectContent>
                  </Select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Válida hasta
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(event) => setValidUntil(event.target.value)}
                  />
                </label>
                <Button
                  type="submit"
                  disabled={
                    saving || !selectedUnit || availableUnits.length === 0
                  }
                >
                  {saving ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : (
                    <Plus aria-hidden="true" />
                  )}
                  Asignar
                </Button>
              </form>
              {availableUnits.length === 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  No hay unidades activas disponibles para asignar.
                </p>
              )}
            </FramePanel>
          </Frame>
          <section className="grid gap-3" aria-label="Historial de unidades">
            <h3 className="text-sm font-semibold">Historial de asignaciones</h3>
            {loading ? (
              <p
                role="status"
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Cargando historial…
              </p>
            ) : assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Este miembro todavía no tiene unidades asignadas.
              </p>
            ) : (
              <div className="divide-y rounded-xl border">
                {assignments.map((assignment) => {
                  const active =
                    !assignment.revokedAt &&
                    (!assignment.validUntil ||
                      new Date(assignment.validUntil).getTime() > Date.now())
                  return (
                    <div
                      key={assignment.id}
                      className="flex flex-wrap items-center gap-3 p-3"
                    >
                      <IconTile variant="soft" size="sm" aria-hidden="true">
                        <Building2 />
                      </IconTile>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {assignment.building} · {assignment.number}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {assignment.role === "owner"
                            ? "Propietario"
                            : assignment.role === "tenant"
                              ? "Inquilino"
                              : "Residente"}{" "}
                          · Desde{" "}
                          {new Date(assignment.validFrom).toLocaleDateString(
                            "es-CR"
                          )}
                          {assignment.validUntil
                            ? ` · Hasta ${new Date(assignment.validUntil).toLocaleDateString("es-CR")}`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        variant={active ? "success-light" : "secondary"}
                        radius="full"
                      >
                        {active ? "Activa" : "Finalizada"}
                      </Badge>
                      {active && !(manager && assignment.role === "owner") && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Quitar asignación ${assignment.code}`}
                          disabled={saving}
                          onClick={() => void revoke(assignment)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
