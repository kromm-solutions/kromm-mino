import type { RequestCategory } from "@/features/solicitudes/services/solicitudes-api"

export const requestCategoryGroupLabels: Record<
  RequestCategory["group"],
  string
> = {
  administration: "Administración",
  finance: "Finanzas",
  security: "Seguridad",
  all: "Todos los equipos",
}
