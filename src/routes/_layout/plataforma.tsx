import { createFileRoute } from "@tanstack/react-router"
import { PlataformaPage } from "@/components/plataforma/plataforma-page"

export const Route = createFileRoute("/_layout/plataforma")({
  component: PlataformaPage,
})
