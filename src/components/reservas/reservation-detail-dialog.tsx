import { CalendarClock, MapPin, UsersRound } from "lucide-react"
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
import type { ReservationItem } from "./reservas-api"
import {
  formatReservationTime,
  reservationStatusLabels,
  reservationStatusVariants,
} from "./reservations-model"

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
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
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
                Detalle de reserva programada del espacio común.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2.5 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span>Filial {item.unitNumber}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {formatReservationTime(item.reservation.startAt, timeZone)} –{" "}
                  {formatReservationTime(item.reservation.endAt, timeZone)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <UsersRound className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {item.reservation.attendeeCount}{" "}
                  {item.reservation.attendeeCount === 1
                    ? "asistente"
                    : "asistentes"}
                </span>
              </div>
              {item.reservation.note && (
                <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  {item.reservation.note}
                </p>
              )}
              {item.reservation.reviewNote && (
                <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                  Revisión: {item.reservation.reviewNote}
                </p>
              )}
            </div>
            <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
              <ReservationActions
                reservation={item.reservation}
                canManage={canManage}
                onUpdate={async (id, status, reviewNote) => {
                  await onUpdate(id, status, reviewNote)
                  onClose()
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Cerrar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
