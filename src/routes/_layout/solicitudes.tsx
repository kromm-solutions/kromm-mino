import { createFileRoute } from "@tanstack/react-router"
import { SolicitudesPage } from "@/components/solicitudes/solicitudes-page"

export const Route = createFileRoute("/_layout/solicitudes")({
  component: SolicitudesPage,
})
