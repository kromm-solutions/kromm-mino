import { createFileRoute } from "@tanstack/react-router"
import { ReservasPage } from "@/features/reservas"

export const Route = createFileRoute("/_layout/reservas")({
  component: ReservasPage,
})
