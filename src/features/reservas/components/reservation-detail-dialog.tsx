import { MapPin, UsersRound } from "lucide-react"
import { Badge } from "@/components/reui/badge"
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
import type { ReservationItem } from "../services/reservas-api"
import {
  reservationStatusLabels,
  reservationStatusVariants,
} from "../types/reservations-model"

export function ReservationDetailDialog({
  item,
  timeZone,
  canManage,
  onClose,
  onUpdate,
}: {
  item: ReservationItem | null
  timeZone: string
  canManage: boolean
  onClose: () => void
  onUpdate: (
    id: string,
    status: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) => Promise<void>
}) {
  const startAt = item ? new Date(item.reservation.startAt) : null
  const endAt = item ? new Date(item.reservation.endAt) : null
  const dateFormatter = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  })
  const timeFormatter = new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  })
  const dateLabel =
    startAt && endAt
      ? dateFormatter.format(startAt) === dateFormatter.format(endAt)
        ? dateFormatter.format(startAt)
        : `${dateFormatter.format(startAt)} – ${dateFormatter.format(endAt)}`
      : ""
  const timeLabel =
    startAt && endAt
      ? `${timeFormatter.format(startAt)} – ${timeFormatter.format(endAt)}`
      : ""

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {item && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle>{item.spaceName}</DialogTitle>
                <Badge
                  variant={reservationStatusVariants[item.reservation.status]}
                >
                  {reservationStatusLabels[item.reservation.status]}
                </Badge>
              </div>
              <DialogDescription>
                {canManage && item.reservation.status === "pending"
                  ? "Revisa la solicitud y decide si aprobarla."
                  : "Detalle de la reserva y su horario."}
              </DialogDescription>
            </DialogHeader>

            <section
              aria-label="Fecha y horario"
              className="grid gap-1 rounded-lg border bg-muted/30 p-3"
            >
              <p className="text-xs font-medium text-muted-foreground">
                Fecha y horario
              </p>
              <p className="text-sm font-medium capitalize">{dateLabel}</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums">
                {timeLabel}
              </p>
            </section>

            <dl className="grid grid-cols-2 gap-2">
              <div className="grid gap-1 rounded-lg border px-3 py-2">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Filial
                </dt>
                <dd className="text-sm font-medium">{item.unitNumber}</dd>
              </div>
              <div className="grid gap-1 rounded-lg border px-3 py-2">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UsersRound className="size-3.5" aria-hidden="true" />
                  Asistentes
                </dt>
                <dd className="text-sm font-medium">
                  {item.reservation.attendeeCount}{" "}
                  {item.reservation.attendeeCount === 1
                    ? "asistente"
                    : "asistentes"}
                </dd>
              </div>
            </dl>

            {item.reservation.note && (
              <section className="grid gap-1">
                <h3 className="text-xs font-medium text-muted-foreground">
                  Nota de la solicitud
                </h3>
                <p className="rounded-lg border bg-muted/30 px-3 py-2 text-sm leading-relaxed">
                  {item.reservation.note}
                </p>
              </section>
            )}
            {item.reservation.reviewNote && (
              <section className="grid gap-1">
                <h3 className="text-xs font-medium text-destructive">
                  Nota de revisión
                </h3>
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive">
                  {item.reservation.reviewNote}
                </p>
              </section>
            )}

            <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
              <ReservationActions
                reservation={item.reservation}
                canManage={canManage}
                onUpdate={async (id, status, reviewNote) => {
                  await onUpdate(id, status, reviewNote)
                  onClose()
                }}
              />
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                Listo
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
