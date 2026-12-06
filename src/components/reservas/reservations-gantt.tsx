import { useMemo, useState } from "react"
import { es } from "date-fns/locale/es"
import { CalendarClock, MapPin, UsersRound } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Gantt } from "@/components/reui/gantt/gantt"
import { mergeGanttI18n } from "@/components/reui/gantt/gantt-i18n"
import { GanttNav } from "@/components/reui/gantt/gantt-nav"
import type {
  GanttEvent,
  GanttOccurrence,
  GanttResource,
} from "@/components/reui/gantt/gantt-types"
import { GanttView } from "@/components/reui/gantt/gantt-view"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ReservationActions } from "./reservation-actions"
import { ReservationEmptyState } from "./reservation-empty-state"
import type {
  ReservableSpace,
  ReservationItem,
  ReservationStatus,
} from "./reservas-api"
import {
  formatReservationTime,
  reservationStatusLabels,
  reservationStatusVariants,
} from "./reservations-model"

interface ReservationsGanttProps {
  isLoading: boolean
  items: ReservationItem[]
  spaces: ReservableSpace[]
  spacesById: Map<string, ReservableSpace>
  canManage: boolean
  canRequest: boolean
  onUpdate: (
    id: string,
    status: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) => Promise<void>
}

const statusColors: Record<ReservationStatus, string> = {
  pending: "var(--color-amber-500)",
  approved: "var(--color-emerald-500)",
  completed: "var(--color-blue-500)",
  rejected: "var(--color-rose-500)",
  cancelled: "var(--color-slate-400)",
  expired: "var(--color-slate-400)",
}

const spacePalette = [
  "var(--color-blue-500)",
  "var(--color-emerald-500)",
  "var(--color-violet-500)",
  "var(--color-amber-500)",
  "var(--color-cyan-500)",
]

const ganttI18nEs = mergeGanttI18n({
  labels: {
    today: "Hoy",
    previous: "Anterior",
    next: "Siguiente",
    addEvent: "Nueva reserva",
    addTask: "Agregar espacio",
    allDay: "Todo el día",
    loading: "Cargando cronograma…",
    event: "Reserva",
    events: (count) => `${count} ${count === 1 ? "reserva" : "reservas"}`,
    week: (weekNumber) => `Semana ${weekNumber}`,
    resources: "Espacios comunes",
    goToDate: "Ir a fecha",
    scheduleHint: "Selecciona un horario",
    scheduleHintDrag: "Arrastra para programar",
    reorder: "Reordenar",
    selectView: "Escala temporal",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    resizePanel: "Ajustar ancho del panel",
    jumpToBar: (title) => `Ir a ${title}`,
    progress: (percent) => `${percent}% completado`,
    durationDays: (days) => `${days} ${days === 1 ? "día" : "días"}`,
    continues: "continúa",
    planned: (rangeLabel) => `Planificado: ${rangeLabel}`,
    milestone: "Hito",
    scales: {
      day: "Día",
      week: "Semana",
      month: "Mes",
      quarter: "Trimestre",
      year: "Año",
    },
  },
})

export function ReservationsGantt({
  isLoading,
  items,
  spaces,
  spacesById,
  canManage,
  canRequest,
  onUpdate,
}: ReservationsGanttProps) {
  const [selectedItem, setSelectedItem] = useState<ReservationItem | null>(null)

  const resources = useMemo<GanttResource[]>(() => {
    const known = new Map<string, GanttResource>()
    spaces.forEach((space, index) => {
      known.set(space.id, {
        id: space.id,
        title: space.name,
        color: space.isActive
          ? spacePalette[index % spacePalette.length]
          : "var(--color-slate-400)",
        scheduleMode: "multiple",
      })
    })
    for (const item of items) {
      if (!known.has(item.reservation.spaceId)) {
        known.set(item.reservation.spaceId, {
          id: item.reservation.spaceId,
          title: item.spaceName,
          color: "var(--color-blue-500)",
          scheduleMode: "multiple",
        })
      }
    }
    return Array.from(known.values())
  }, [items, spaces])

  const events = useMemo<GanttEvent<ReservationItem>[]>(
    () =>
      items.map((item) => ({
        id: item.reservation.id,
        resourceId: item.reservation.spaceId,
        title: `Filial ${item.unitNumber} · ${reservationStatusLabels[item.reservation.status]}`,
        start: new Date(item.reservation.startAt),
        end: new Date(item.reservation.endAt),
        color: statusColors[item.reservation.status],
        readOnly: true,
        draggable: false,
        resizable: false,
        data: item,
      })),
    [items]
  )

  const timeZone = useMemo(
    () =>
      spaces.find((space) => space.policy?.timezone)?.policy?.timezone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    [spaces]
  )

  const defaultDate = useMemo(() => {
    const first = items[0]?.reservation.startAt
    return first ? new Date(first) : new Date()
  }, [items])

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando cronograma de reservas"
        className="grid gap-3 rounded-lg border p-4"
      >
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded bg-muted/60" />
      </div>
    )
  }

  if (resources.length === 0) {
    return (
      <ReservationEmptyState
        icon={<CalendarClock />}
        title="Sin espacios configurados"
        description={
          canManage
            ? "Configura al menos un espacio reservable para visualizar su cronograma."
            : canRequest
              ? "Cuando el condominio habilite espacios aparecerán aquí."
              : "El condominio aún no tiene espacios abiertos para reservar."
        }
      />
    )
  }

  const selectedTimezone = selectedItem
    ? (spacesById.get(selectedItem.reservation.spaceId)?.policy?.timezone ??
      timeZone)
    : timeZone

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="max-w-full min-w-0 overflow-hidden rounded-lg border bg-card">
        <Gantt<ReservationItem>
          events={events}
          resources={resources}
          defaultScale="week"
          defaultDate={defaultDate}
          locale={es}
          timeZone={timeZone}
          i18n={ganttI18nEs}
          interactions={{ drag: false, resize: false, selectSlot: false }}
          rowCheckboxes={false}
          summaryBars={false}
          baselineBars={false}
          dependencyLines={false}
          treePanel={{ width: 220 }}
          onEventClick={(occurrence: GanttOccurrence<ReservationItem>) => {
            if (occurrence.event.data) setSelectedItem(occurrence.event.data)
          }}
          renderResourceLabel={({ resource }) => {
            const space = spacesById.get(resource.id)
            return (
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="truncate font-medium">{resource.title}</span>
                {space && !space.isActive && (
                  <Badge variant="outline" size="xs">
                    Pausado
                  </Badge>
                )}
              </div>
            )
          }}
          renderNoResources={() => (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No hay espacios para mostrar.
            </div>
          )}
        >
          <GanttNav />
          <GanttView className="max-h-[30rem] min-h-72" />
        </Gantt>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ background: statusColors.pending }}
              aria-hidden="true"
            />
            Pendiente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ background: statusColors.approved }}
              aria-hidden="true"
            />
            Aprobada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ background: statusColors.completed }}
              aria-hidden="true"
            />
            Completada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ background: statusColors.rejected }}
              aria-hidden="true"
            />
            Rechazada
          </span>
        </div>
        <span>
          Haz clic en una barra del cronograma para ver detalles o aprobar.
        </span>
      </div>

      <Dialog
        open={selectedItem !== null}
        onOpenChange={(open) => !open && setSelectedItem(null)}
      >
        <DialogContent>
          {selectedItem && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{selectedItem.spaceName}</DialogTitle>
                  <Badge
                    variant={
                      reservationStatusVariants[selectedItem.reservation.status]
                    }
                  >
                    {reservationStatusLabels[selectedItem.reservation.status]}
                  </Badge>
                </div>
                <DialogDescription>
                  Detalle de reserva programada en el cronograma.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2.5 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  <span>Filial {selectedItem.unitNumber}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CalendarClock
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {formatReservationTime(
                      selectedItem.reservation.startAt,
                      selectedTimezone
                    )}{" "}
                    –{" "}
                    {formatReservationTime(
                      selectedItem.reservation.endAt,
                      selectedTimezone
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <UsersRound className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedItem.reservation.attendeeCount}{" "}
                    {selectedItem.reservation.attendeeCount === 1
                      ? "asistente"
                      : "asistentes"}
                  </span>
                </div>
                {selectedItem.reservation.note && (
                  <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    {selectedItem.reservation.note}
                  </p>
                )}
                {selectedItem.reservation.reviewNote && (
                  <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                    Revisión: {selectedItem.reservation.reviewNote}
                  </p>
                )}
              </div>
              <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
                <ReservationActions
                  reservation={selectedItem.reservation}
                  canManage={canManage}
                  onUpdate={async (id, status, reviewNote) => {
                    await onUpdate(id, status, reviewNote)
                    setSelectedItem(null)
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedItem(null)}
                >
                  Cerrar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
