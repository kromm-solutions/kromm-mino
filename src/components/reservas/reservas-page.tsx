import { useMemo, useState } from "react"
import {
  Building2,
  CalendarDays,
  CalendarRange,
  CircleAlert,
  LayoutList,
  LoaderCircle,
  Plus,
  RefreshCw,
} from "lucide-react"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { ReservationEmptyState } from "./reservation-empty-state"
import { ReservationFormDialog } from "./reservation-form-dialog"
import { ReservationsGantt } from "./reservations-gantt"
import { ReservationsList } from "./reservations-list"
import { ReservationsToolbar } from "./reservations-toolbar"
import { SpaceManagementDialog } from "./space-management-dialog"
import { useReservationsController } from "./use-reservations-controller"

export function ReservasPage() {
  const controller = useReservationsController()
  const {
    activeCondominium,
    activeCondominiumId,
    canManage,
    canUse,
    spaces,
    units,
    status,
    setStatus,
    search,
    setSearch,
    isLoading,
    isRefreshing,
    error,
    requestOpen,
    setRequestOpen,
    spaceManagementOpen,
    setSpaceManagementOpen,
    refresh,
    filtered,
    counts,
    handleUpdate,
    reservations,
  } = controller

  const [viewMode, setViewMode] = useState<"gantt" | "list">("gantt")
  const isResident = activeCondominium?.role === "resident"

  async function onUpdateWithFeedback(
    id: string,
    nextStatus: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) {
    await handleUpdate(id, nextStatus, reviewNote)
    const label =
      nextStatus === "approved"
        ? "Reserva aprobada"
        : nextStatus === "rejected"
          ? "Reserva rechazada"
          : "Reserva cancelada"
    toast.add({
      title: label,
      description: "El estado de la reserva se actualizó correctamente.",
      type: nextStatus === "approved" ? "success" : "info",
    })
  }

  const spacesById = useMemo(
    () => new Map(spaces.map((space) => [space.id, space])),
    [spaces]
  )
  const bookableSpaces = useMemo(
    () => spaces.filter((space) => space.isActive && space.policy),
    [spaces]
  )
  const activeSpaceCount = useMemo(
    () => spaces.filter((space) => space.isActive).length,
    [spaces]
  )

  const newReservationDisabledReason = !bookableSpaces.length
    ? "No hay espacios abiertos para reservar."
    : !units.length
      ? "No tienes unidades asociadas para reservar."
      : undefined

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <Frame spacing="sm">
        <FrameHeader className="flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <IconTile aria-hidden="true" size="lg" variant="elevated">
              <CalendarDays />
            </IconTile>
            <div className="min-w-0">
              <FrameTitle className="truncate text-base">Reservas</FrameTitle>
              <FrameDescription className="truncate">
                Administra solicitudes y espacios comunes de{" "}
                {activeCondominium?.name ?? "tu condominio"}.
              </FrameDescription>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            <Button
              aria-label="Actualizar reservas"
              disabled={isLoading || isRefreshing || !activeCondominiumId}
              onClick={() => void refresh(true)}
              size="icon"
              variant="outline"
            >
              {isRefreshing ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <RefreshCw />
              )}
            </Button>
            {isResident && (
              <span title={newReservationDisabledReason}>
                <Button
                  disabled={Boolean(newReservationDisabledReason)}
                  onClick={() => setRequestOpen(true)}
                >
                  <Plus aria-hidden="true" />
                  <span className="hidden sm:inline">Nueva reserva</span>
                  <span className="sm:hidden">Nueva</span>
                </Button>
              </span>
            )}
            {canManage && activeCondominiumId && (
              <Button
                aria-label="Espacios comunes"
                onClick={() => setSpaceManagementOpen(true)}
                variant="outline"
              >
                <Building2 aria-hidden="true" />
                <span className="hidden sm:inline">Espacios comunes</span>
              </Button>
            )}
          </div>
        </FrameHeader>

        <FramePanel className="overflow-hidden p-0">
          {activeCondominium && !canUse ? (
            <div className="p-4 sm:p-5">
              <ReservationEmptyState
                icon={<CircleAlert />}
                title="Reservas no disponibles"
                description="Este módulo está habilitado para propietarios, administradores y residentes."
              />
            </div>
          ) : !activeCondominium ? (
            <div className="p-4 sm:p-5">
              <ReservationEmptyState
                icon={<Building2 />}
                title="Selecciona un condominio"
                description="Elige un espacio de trabajo para consultar sus reservas."
              />
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="@container/kpis border-b">
                <dl className="grid grid-cols-2 gap-px bg-border @xl/kpis:grid-cols-4">
                  <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                    <dt className="text-xs text-muted-foreground">
                      Total reservas
                    </dt>
                    <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                      {counts.all}
                    </dd>
                    <dd className="truncate text-xs text-muted-foreground tabular-nums">
                      {filtered.length} visibles con filtros
                    </dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                    <dt className="text-xs text-muted-foreground">
                      Pendientes de revisión
                    </dt>
                    <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                      {counts.pending}
                    </dd>
                    <dd className="truncate text-xs text-amber-600 tabular-nums dark:text-amber-400">
                      {counts.pending > 0 ? "Requieren atención" : "Al día"}
                    </dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                    <dt className="text-xs text-muted-foreground">Aprobadas</dt>
                    <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                      {counts.approved}
                    </dd>
                    <dd className="truncate text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                      {counts.completed} completadas
                    </dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                    <dt className="text-xs text-muted-foreground">
                      Espacios activos
                    </dt>
                    <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                      {activeSpaceCount}
                    </dd>
                    <dd className="truncate text-xs text-muted-foreground tabular-nums">
                      de {spaces.length} configurados
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-col gap-4 p-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <ReservationsToolbar
                      status={status}
                      counts={counts}
                      search={search}
                      onStatusChange={setStatus}
                      onSearchChange={setSearch}
                    />
                  </div>
                  <div
                    role="group"
                    aria-label="Modo de visualización de reservas"
                    className="inline-flex w-fit shrink-0 items-center rounded-lg border bg-muted/40 p-0.5"
                  >
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === "gantt" ? "secondary" : "ghost"}
                      aria-pressed={viewMode === "gantt"}
                      onClick={() => setViewMode("gantt")}
                    >
                      <CalendarRange aria-hidden="true" />
                      Cronograma
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === "list" ? "secondary" : "ghost"}
                      aria-pressed={viewMode === "list"}
                      onClick={() => setViewMode("list")}
                    >
                      <LayoutList aria-hidden="true" />
                      Lista
                    </Button>
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="text-sm text-destructive">{error}</p>
                    <Button
                      onClick={() => void refresh()}
                      size="sm"
                      variant="outline"
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : viewMode === "gantt" ? (
                  <ReservationsGantt
                    isLoading={isLoading}
                    items={filtered}
                    spaces={spaces}
                    spacesById={spacesById}
                    canManage={canManage}
                    canRequest={bookableSpaces.length > 0}
                    onUpdate={onUpdateWithFeedback}
                  />
                ) : (
                  <ReservationsList
                    isLoading={isLoading}
                    items={filtered}
                    totalCount={reservations.length}
                    spacesById={spacesById}
                    canManage={canManage}
                    canRequest={bookableSpaces.length > 0}
                    onUpdate={onUpdateWithFeedback}
                  />
                )}
              </div>
            </div>
          )}
        </FramePanel>
      </Frame>

      {isResident && activeCondominiumId && (
        <ReservationFormDialog
          open={requestOpen}
          onOpenChange={setRequestOpen}
          condominiumId={activeCondominiumId}
          spaces={bookableSpaces}
          units={units}
          onCreated={() => refresh(true)}
        />
      )}
      {canManage && activeCondominiumId && (
        <SpaceManagementDialog
          open={spaceManagementOpen}
          onOpenChange={setSpaceManagementOpen}
          condominiumId={activeCondominiumId}
          spaces={spaces}
          onSaved={() => refresh(true)}
        />
      )}
    </div>
  )
}
