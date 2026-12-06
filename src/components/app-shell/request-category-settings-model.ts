import type { RequestCategory } from "@/components/solicitudes/solicitudes-api"

export const requestCategoryGroupLabels: Record<
  RequestCategory["group"],
  string
> = {
  administration: "Administración",
  finance: "Finanzas",
  security: "Seguridad",
  all: "Todos los equipos",
}
