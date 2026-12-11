import { createFileRoute } from "@tanstack/react-router"
import { SolicitudesPage } from "@/features/solicitudes"

export const Route = createFileRoute("/_layout/solicitudes")({
  component: SolicitudesPage,
})

