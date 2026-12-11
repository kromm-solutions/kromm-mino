import { createFileRoute } from "@tanstack/react-router"
import { PlataformaPage } from "@/features/plataforma"

export const Route = createFileRoute("/_layout/plataforma")({
  component: PlataformaPage,
})
