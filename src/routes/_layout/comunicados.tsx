import { createFileRoute } from "@tanstack/react-router"
import { ComunicadosPage } from "@/components/comunicados/comunicados-page"

export const Route = createFileRoute("/_layout/comunicados")({
  component: ComunicadosPage,
})
