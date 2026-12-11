import type { RequestStatus } from "../services/solicitudes-api"

export type StatusFilter = "all" | RequestStatus

export type RequestCounts = Record<StatusFilter, number>

export const statusLabels: Record<RequestStatus, string> = {
  new: "Nueva",
  in_progress: "En proceso",
  resolved: "Resuelta",
  closed: "Cerrada",
}

export const statusVariants: Record<
  RequestStatus,
  "info-light" | "warning-light" | "success-light" | "secondary"
> = {
  new: "info-light",
  in_progress: "warning-light",
  resolved: "success-light",
  closed: "secondary",
}

export function formatRequestDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function formatRequestShortDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

