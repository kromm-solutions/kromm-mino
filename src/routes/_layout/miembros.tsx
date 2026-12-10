import { createFileRoute } from "@tanstack/react-router"
import { MiembrosPage } from "@/features/miembros"

export const Route = createFileRoute("/_layout/miembros")({
  component: MiembrosPage,
})
