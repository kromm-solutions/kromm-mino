import { CalendarDays } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import type { ReservationItem } from "./reservas-api"
import { ReservationActions } from "./reservation-actions"
import {
  formatReservationTime,
  reservationStatusLabels,
  reservationStatusVariants,
} from "./reservations-model"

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
  return (
    <article className="flex flex-col gap-3 px-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-4">
      <div className="flex min-w-0 gap-3">
        <IconTile
          aria-hidden="true"
          className="mt-0.5 shrink-0"
          size="sm"
          variant="outline"
        >
          <CalendarDays />
        </IconTile>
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
          <p className="text-sm wrap-break-word text-muted-foreground">
            {formatReservationTime(reservation.startAt, timezone)}–
            {new Intl.DateTimeFormat("es", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: timezone,
            }).format(new Date(reservation.endAt))}
            <span className="mx-1.5">·</span>
            {item.unitNumber}
            <span className="mx-1.5">·</span>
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
      </div>
      <div className="sm:pl-12">
        <ReservationActions
          reservation={reservation}
          canManage={canManage}
          onUpdate={onUpdate}
        />
      </div>
    </article>
  )
}
