import { useEffect, useState, type FormEvent } from "react"
import { Building2, LoaderCircle, Save, ShieldCheck } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import {
  getCondominiumSeats,
  type CondominiumSeatSummary,
} from "@/features/miembros/services/miembros-api"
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
import { Input } from "@/components/ui/input"

export function CondominiumSettings() {
  const { activeCondominium, activeCondominiumId, updateCondominium } =
    useCondominium()
  const [name, setName] = useState(activeCondominium?.name ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [seats, setSeats] = useState<CondominiumSeatSummary | null>(null)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"

  useEffect(() => {
    setName(activeCondominium?.name ?? "")
    setSaved(false)
  }, [activeCondominium?.id, activeCondominium?.name])

  useEffect(() => {
    if (!activeCondominiumId) {
      setSeats(null)
      return
    }
    let cancelled = false
    void getCondominiumSeats(activeCondominiumId)
      .then((result) => {
        if (!cancelled) setSeats(result.seats)
      })
      .catch(() => {
        if (!cancelled) setSeats(null)
      })
    return () => {
      cancelled = true
    }
  }, [activeCondominiumId])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await updateCondominium(name.trim())
      setSaved(true)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el nombre."
      )
    } finally {
      setSaving(false)
    }
  }

  if (!activeCondominiumId || !activeCondominium) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Selecciona un condominio para consultar sus datos.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="flex flex-row items-center gap-3 p-0">
            <IconTile variant="soft" size="sm" aria-hidden="true">
              <Building2 />
            </IconTile>
            <div className="grid gap-0.5">
              <FrameTitle>Espacio de trabajo activo</FrameTitle>
              <FrameDescription>
                Datos básicos y acceso del condominio seleccionado.
              </FrameDescription>
            </div>
          </FrameHeader>
        </FramePanel>
        <FramePanel className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1">
            <span className="text-xs text-muted-foreground">Tu rol</span>
            <Badge variant="secondary" radius="full" className="w-fit">
              {activeCondominium.role === "owner"
                ? "Propietario"
                : activeCondominium.role === "manager"
                  ? "Administrador"
                  : activeCondominium.role === "finance"
                    ? "Finanzas"
                    : activeCondominium.role === "security"
                      ? "Seguridad"
                      : "Residente"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Los cambios se reflejan en el selector del espacio de trabajo.
          </p>
        </FramePanel>
      </Frame>

      {seats && (
        <Frame spacing="sm">
          <FramePanel>
            <FrameHeader className="flex flex-row items-center gap-3 p-0">
              <IconTile variant="soft" size="sm" aria-hidden="true">
                <ShieldCheck />
              </IconTile>
              <div className="grid gap-0.5">
                <FrameTitle>Plan y asientos</FrameTitle>
                <FrameDescription>
                  Cupo de miembros activos e invitaciones pendientes de este
                  condominio.
                </FrameDescription>
              </div>
            </FrameHeader>
          </FramePanel>
          <FramePanel className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">Plan {seats.planName}</span>
              <Badge
                variant={seats.isAtLimit ? "warning-light" : "secondary"}
                radius="full"
              >
                {seats.seatLimit === null
                  ? `${seats.usedSeats} / ∞ asientos`
                  : `${seats.usedSeats} / ${seats.seatLimit} asientos`}
              </Badge>
            </div>
            <SeatUsageBar
              usedSeats={seats.usedSeats}
              seatLimit={seats.seatLimit}
              activeMembers={seats.activeMembers}
              activeInvitations={seats.activeInvitations}
            />
          </FramePanel>
        </Frame>
      )}

      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="p-0">
            <FrameTitle>Nombre del condominio</FrameTitle>
            <FrameDescription>
              Este nombre aparece en el menú del espacio de trabajo.
            </FrameDescription>
          </FrameHeader>
        </FramePanel>
        <FramePanel>
          <form
            className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
            onSubmit={submit}
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre
              <Input
                value={name}
                onChange={(event) => {
                  setName(event.currentTarget.value)
                  setSaved(false)
                }}
                minLength={2}
                maxLength={120}
                required
                disabled={!canManage || saving}
              />
            </label>
            {canManage && (
              <Button
                type="submit"
                disabled={
                  saving ||
                  name.trim().length < 2 ||
                  name.trim() === activeCondominium.name
                }
              >
                {saving ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Save aria-hidden="true" />
                )}
                Guardar nombre
              </Button>
            )}
          </form>
          {!canManage && (
            <p className="mt-3 text-sm text-muted-foreground">
              Solo propietarios y administradores pueden cambiar este dato.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {saved && (
            <p role="status" className="mt-3 text-sm text-success">
              Nombre actualizado.
            </p>
          )}
        </FramePanel>
      </Frame>
    </div>
  )
}
