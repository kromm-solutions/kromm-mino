import { createFileRoute } from "@tanstack/react-router"
import { EstacionamientosPage } from "@/features/estacionamientos"

export const Route = createFileRoute("/_layout/estacionamientos")({
  component: EstacionamientosPage,
})
