import { createFileRoute } from "@tanstack/react-router"
import { ComitesPage } from "@/features/comites"

export const Route = createFileRoute("/_layout/comites")({
  component: ComitesPage,
})
