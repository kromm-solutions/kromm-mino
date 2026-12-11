import { useMemo, useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale/es"
import { CalendarClock } from "lucide-react"
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import { mergeEventCalendarI18n } from "@/components/reui/event-calendar/event-calendar-i18n"
import { EventCalendarNav } from "@/components/reui/event-calendar/event-calendar-nav"
import type {
  CalendarEvent,
  EventCalendarOccurrence,
} from "@/components/reui/event-calendar/event-calendar-types"
import { ReservationDetailDialog } from "./reservation-detail-dialog"
import { ReservationEmptyState } from "./reservation-empty-state"
import { reservationStatusLabels } from "../types/reservations-model"
import type {
  ReservableSpace,
  ReservationItem,
  ReservationStatus,
} from "../services/reservas-api"

const statusColors: Record<ReservationStatus, string> = {
  pending: "var(--color-amber-500)",
  approved: "var(--color-emerald-500)",
  completed: "var(--color-blue-500)",
  rejected: "var(--color-rose-500)",
  cancelled: "var(--color-slate-400)",
  expired: "var(--color-slate-400)",
}

const calendarI18nEs = mergeEventCalendarI18n({
  labels: {
    today: "Hoy",
    previous: "Anterior",
    next: "Siguiente",
    addEvent: "Nueva reserva",
    allDay: "Todo el día",
    more: (count) => `+${count} más`,
    noEvents: "No hay reservas en este período",
    loading: "Cargando calendario…",
    event: "Reserva",
    events: (count) => `${count} ${count === 1 ? "reserva" : "reservas"}`,
    selectView: "Cambiar vista",
    week: (weekNumber) => `Semana ${weekNumber}`,
    resources: "Espacios comunes",
    goToDate: "Ir a fecha",
  },
  viewNames: {
    month: "Mes",
    week: "Semana",
    day: "Día",
    days: (count) => `${count} días`,
    agenda: "Agenda",
    resource: "Espacios",
  },
  formats: {
    eventTime: "HH:mm",
  },
  functions: {
    formatEventTime: (start, _end, allDay) =>
      allDay ? "Todo el día" : format(start, "HH:mm", { locale: es }),
  },
})

export function ReservationsCalendar({
  isLoading,
  items,
  spaces,
  spacesById,
  canManage,
  canRequest,
  onUpdate,
}: {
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
}) {
  const [selectedItem, setSelectedItem] = useState<ReservationItem | null>(null)

  const events = useMemo<CalendarEvent<ReservationItem>[]>(
    () =>
      items.map((item) => ({
        id: item.reservation.id,
        title: `${item.spaceName} · Filial ${item.unitNumber} · ${reservationStatusLabels[item.reservation.status]}`,
        start: new Date(item.reservation.startAt),
        end: new Date(item.reservation.endAt),
        color: statusColors[item.reservation.status],
        readOnly: true,
        data: item,
      })),
    [items]
  )

  const [defaultDate] = useState(() => new Date())

  const timeZone = useMemo(
    () =>
      spaces.find((s) => s.policy?.timezone)?.policy?.timezone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    [spaces]
  )

  if (isLoading && spaces.length === 0) {
    return (
      <div
        role="status"
        aria-label="Cargando calendario"
        className="grid gap-3 p-4 sm:p-5"
      >
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-72 animate-pulse rounded bg-muted/60" />
      </div>
    )
  }

  if (spaces.length === 0) {
    return (
      <div className="p-6 sm:p-8">
        <ReservationEmptyState
          icon={<CalendarClock />}
          title="Sin espacios configurados"
          description={
            canManage
              ? "Configura al menos un espacio reservable para visualizar su calendario."
              : canRequest
                ? "Cuando el condominio habilite espacios aparecerán aquí."
                : "El condominio aún no tiene espacios abiertos para reservar."
          }
        />
      </div>
    )
  }

  const selectedTimezone = selectedItem
    ? (spacesById.get(selectedItem.reservation.spaceId)?.policy?.timezone ??
      timeZone)
    : timeZone

  return (
    <div className="flex min-w-0 flex-col">
      <div className="max-w-full min-w-0 overflow-hidden bg-card">
        <EventCalendar<ReservationItem>
          events={events}
          defaultView="month"
          views={["month", "week", "day", "agenda"]}
          defaultDate={defaultDate}
          locale={es}
          timeZone={timeZone}
          i18n={calendarI18nEs}
          interactions={{ drag: false, resize: false, selectSlot: false }}
          showDayAddButton={false}
          onEventClick={(
            occurrence: EventCalendarOccurrence<ReservationItem>
          ) => {
            if (occurrence.event.data) setSelectedItem(occurrence.event.data)
          }}
        >
          <EventCalendarNav />
          <EventCalendarContent />
        </EventCalendar>
      </div>

      <ReservationDetailDialog
        item={selectedItem}
        timeZone={selectedTimezone}
        canManage={canManage}
        onClose={() => setSelectedItem(null)}
        onUpdate={onUpdate}
      />
    </div>
  )
}
