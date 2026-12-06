import { createFileRoute } from "@tanstack/react-router"
import { ReservasPage } from "@/components/reservas/reservas-page"

export const Route = createFileRoute("/_layout/reservas")({
  component: ReservasPage,
})
