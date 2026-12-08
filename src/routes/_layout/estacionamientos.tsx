import { createFileRoute } from "@tanstack/react-router"
import { EstacionamientosPage } from "@/components/estacionamientos/estacionamientos-page"

export const Route = createFileRoute("/_layout/estacionamientos")({
  component: EstacionamientosPage,
})
