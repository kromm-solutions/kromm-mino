import type { ComponentProps } from "react"
import { CalendarClock } from "lucide-react"
import { ReservationEmptyState } from "./reservation-empty-state"
import { ReservationRow } from "./reservation-row"
import type { useReservationsController } from "../hooks/use-reservations-controller"

type Controller = ReturnType<typeof useReservationsController>
type RowProps = ComponentProps<typeof ReservationRow>

interface ReservationsListProps {
  isLoading: boolean
  items: RowProps["item"][]
  totalCount: number
  spacesById: Map<string, Controller["spaces"][number]>
  canManage: boolean
  canRequest: boolean
  onUpdate: RowProps["onUpdate"]
}

export function ReservationsList({
  isLoading,
  items,
  totalCount,
  spacesById,
  canManage,
  canRequest,
  onUpdate,
}: ReservationsListProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Cargando reservas"
        className="divide-y"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 p-4">
            <div className="size-10 animate-pulse rounded-lg bg-muted" />
            <div className="grid flex-1 gap-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length > 0) {
    return (
      <div className="divide-y">
        {items.map((item) => (
          <ReservationRow
            key={item.reservation.id}
            item={item}
            timezone={
              spacesById.get(item.reservation.spaceId)?.policy?.timezone ??
              "UTC"
            }
            canManage={canManage}
            onUpdate={onUpdate}
          />
        ))}
      </div>
    )
  }

  const hasReservations = totalCount > 0

  return (
    <div className="p-6 sm:p-8">
      <ReservationEmptyState
        icon={<CalendarClock />}
        title={
          hasReservations ? "No hay coincidencias" : "Todavía no hay reservas"
        }
        description={
          hasReservations
            ? "Prueba con otro estado o término de búsqueda."
            : canManage
              ? "Cuando los residentes soliciten un espacio, sus reservas aparecerán aquí."
              : canRequest
                ? "Puedes solicitar un espacio común cuando lo necesites."
                : "El condominio aún no tiene espacios abiertos para reservar."
        }
      />
    </div>
  )
}
