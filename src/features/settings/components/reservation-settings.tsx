import { useCallback, useEffect, useState } from "react"
import { CalendarDays, LoaderCircle, Settings2 } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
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
import { SpaceManagementDialog } from "@/features/reservas/components/space-management-dialog"
import {
  listReservableSpaces,
  type ReservableSpace,
} from "@/features/reservas/services/reservas-api"

export function ReservationSettings({ active }: { active: boolean }) {
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [spaces, setSpaces] = useState<ReservableSpace[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [managementOpen, setManagementOpen] = useState(false)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"

  const refresh = useCallback(async () => {
    if (!activeCondominiumId) return
    setLoading(true)
    setError(null)
    try {
      setSpaces(await listReservableSpaces(activeCondominiumId))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los espacios reservables."
      )
    } finally {
      setLoading(false)
    }
  }, [activeCondominiumId])

  useEffect(() => {
    if (active && canManage) void refresh()
  }, [active, canManage, refresh])

  if (!activeCondominiumId) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Selecciona un condominio para administrar sus reservas.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  if (!canManage) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Solo propietarios y administradores pueden cambiar espacios y
            políticas de reserva.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  const activeSpaceCount = spaces.filter((space) => space.isActive).length

  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="flex-row items-center justify-between gap-3 p-0">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <IconTile variant="frame" size="sm" aria-hidden="true">
                <CalendarDays />
              </IconTile>
              <div className="grid gap-0.5">
                <FrameTitle>Espacios reservables</FrameTitle>
                <FrameDescription>
                  Crea espacios con horarios y políticas, y activa o pausa los
                  que ya existen.
                </FrameDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => setManagementOpen(true)}
            >
              {loading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <Settings2 aria-hidden="true" />
              )}
              Administrar espacios
            </Button>
          </FrameHeader>
        </FramePanel>
        <FramePanel>
          {error ? (
            <div className="grid justify-items-start gap-3">
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
              >
                Reintentar
              </Button>
            </div>
          ) : loading ? (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              Cargando espacios…
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {spaces.length === 0
                  ? "Aún no hay espacios configurados."
                  : `${activeSpaceCount} de ${spaces.length} espacios disponibles.`}
              </p>
              <Badge
                variant={activeSpaceCount ? "success-light" : "secondary"}
                radius="full"
              >
                {activeSpaceCount} activos
              </Badge>
            </div>
          )}
        </FramePanel>
      </Frame>

      <SpaceManagementDialog
        open={active && managementOpen}
        onOpenChange={setManagementOpen}
        condominiumId={activeCondominiumId}
        spaces={spaces}
        onSaved={refresh}
      />
    </div>
  )
}
