import { createFileRoute } from "@tanstack/react-router"
import { MiembrosPage } from "@/components/miembros/miembros-page"

export const Route = createFileRoute("/_layout/miembros")({
  component: MiembrosPage,
})
