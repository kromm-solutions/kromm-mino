import { Badge } from "@/components/reui/badge"
import type { ReservationItem } from "../services/reservas-api"
import { ReservationActions } from "./reservation-actions"
import {
  reservationStatusLabels,
  reservationStatusVariants,
} from "../types/reservations-model"

export function ReservationRow({
  item,
  timezone,
  canManage,
  onUpdate,
}: {
  item: ReservationItem
  timezone: string
  canManage: boolean
  onUpdate: (
    id: string,
    status: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) => Promise<void>
}) {
  const reservation = item.reservation
  const date = new Intl.DateTimeFormat("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: timezone,
  }).format(new Date(reservation.startAt))
  const time = new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  })

  return (
    <article className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-3 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-4 sm:px-4">
      <time
        dateTime={reservation.startAt}
        className="grid content-center gap-1 rounded-md bg-muted/40 px-2 py-2 text-center tabular-nums"
      >
        <span className="text-xs font-medium text-muted-foreground capitalize">
          {date}
        </span>
        <span className="text-sm font-semibold text-foreground">
          {time.format(new Date(reservation.startAt))}
        </span>
      </time>
      <div className="grid min-w-0 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium">{item.spaceName}</h3>
          <Badge
            radius="full"
            size="sm"
            variant={reservationStatusVariants[reservation.status]}
          >
            {reservationStatusLabels[reservation.status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Hasta las {time.format(new Date(reservation.endAt))}
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          Filial {item.unitNumber}
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          {reservation.attendeeCount}{" "}
          {reservation.attendeeCount === 1 ? "persona" : "personas"}
        </p>
        {reservation.note && (
          <p className="text-sm wrap-break-word">{reservation.note}</p>
        )}
        {reservation.reviewNote && (
          <p className="text-sm wrap-break-word text-muted-foreground">
            Nota de revisión: {reservation.reviewNote}
          </p>
        )}
      </div>
      <div className="col-start-2 sm:col-auto sm:justify-self-end">
        <ReservationActions
          reservation={reservation}
          canManage={canManage}
          onUpdate={onUpdate}
        />
      </div>
    </article>
  )
}
