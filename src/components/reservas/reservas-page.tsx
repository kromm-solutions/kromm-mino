import { useMemo, useState } from "react"
import {
  Building2,
  CalendarDays,
  CalendarRange,
  CircleAlert,
  LayoutList,
  Plus,
} from "lucide-react"
import { KpiStrip } from "@/components/app-shell/kpi-strip"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { ReservationEmptyState } from "./reservation-empty-state"
import { ReservationFormDialog } from "./reservation-form-dialog"
import { ReservationsCalendar } from "./reservations-calendar"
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

  const [viewMode, setViewMode] = useState<"gantt" | "calendar" | "list">(
    "gantt"
  )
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
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Reservas</PageHeaderTitle>
          <PageHeaderDescription>
            Administra solicitudes y espacios comunes de{" "}
            {activeCondominium?.name ?? "tu condominio"}.
          </PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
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
              <span className="sm:hidden">Espacios</span>
            </Button>
          )}
        </PageHeaderActions>
      </PageHeader>

      {activeCondominium && !canUse ? (
        <Frame spacing="sm">
          <FramePanel className="p-4 sm:p-5">
            <ReservationEmptyState
              icon={<CircleAlert />}
              title="Reservas no disponibles"
              description="Este módulo está habilitado para propietarios, administradores y residentes."
            />
          </FramePanel>
        </Frame>
      ) : !activeCondominium ? (
        <Frame spacing="sm">
          <FramePanel className="p-4 sm:p-5">
            <ReservationEmptyState
              icon={<Building2 />}
              title="Selecciona un condominio"
              description="Elige un espacio de trabajo para consultar sus reservas."
            />
          </FramePanel>
        </Frame>
      ) : (
        <>
          <KpiStrip
            ariaLabel="Resumen de reservas"
            items={[
              {
                label: "Total reservas",
                value: counts.all,
                detail: `${filtered.length} visibles con filtros`,
              },
              {
                label: "Pendientes de revisión",
                value: counts.pending,
                detail: counts.pending > 0 ? "Requieren atención" : "Al día",
                tone: counts.pending > 0 ? "warning" : "default",
              },
              {
                label: "Aprobadas",
                value: counts.approved,
                detail: `${counts.completed} completadas`,
                tone: counts.approved > 0 ? "success" : "default",
              },
              {
                label: "Espacios activos",
                value: activeSpaceCount,
                detail: `de ${spaces.length} configurados`,
              },
            ]}
          />

          <Frame spacing="sm">
            <FramePanel
              className={
                viewMode === "gantt"
                  ? "flex flex-col gap-0 overflow-hidden p-0"
                  : "flex flex-col gap-4 p-4"
              }
            >
              <div
                className={`flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between ${
                  viewMode === "gantt" ? "border-b px-4 py-3 sm:px-5" : ""
                }`}
              >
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
                    variant={viewMode === "calendar" ? "secondary" : "ghost"}
                    aria-pressed={viewMode === "calendar"}
                    onClick={() => setViewMode("calendar")}
                  >
                    <CalendarDays aria-hidden="true" />
                    Calendario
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
              ) : viewMode === "calendar" ? (
                <ReservationsCalendar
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
            </FramePanel>
          </Frame>
        </>
      )}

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
    </PageLayout>
  )
}
