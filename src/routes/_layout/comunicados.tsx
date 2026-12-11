import { createFileRoute } from "@tanstack/react-router"
import { ComunicadosPage } from "@/features/comunicados"

export const Route = createFileRoute("/_layout/comunicados")({
  component: ComunicadosPage,
})
