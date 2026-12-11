import type {
  ReservationItem,
  ReservationStatus,
} from "../services/reservas-api"

export type ReservationStatusFilter =
  "all" | "pending" | "approved" | "completed"

export const reservationStatusLabels: Record<ReservationStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  expired: "Vencida",
  cancelled: "Cancelada",
  completed: "Completada",
}

export const reservationStatusVariants: Record<
  ReservationStatus,
  | "warning-light"
  | "info-light"
  | "destructive-light"
  | "success-light"
  | "outline"
> = {
  pending: "warning-light",
  approved: "info-light",
  rejected: "destructive-light",
  expired: "outline",
  cancelled: "outline",
  completed: "success-light",
}

export const reservationStatusFilters: Array<{
  value: ReservationStatusFilter
  label: string
}> = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Pendientes" },
  { value: "approved", label: "Aprobadas" },
  { value: "completed", label: "Completadas" },
]

export function isReservationManager(role: string | undefined) {
  return role === "owner" || role === "manager"
}

export function formatReservationTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(value))
}

export function reservationMatches(item: ReservationItem, term: string) {
  const query = term.trim().toLocaleLowerCase()
  if (!query) return true
  return [
    item.spaceName,
    item.unitNumber,
    item.reservation.note ?? "",
    item.reservation.reviewNote ?? "",
  ].some((value) => value.toLocaleLowerCase().includes(query))
}
