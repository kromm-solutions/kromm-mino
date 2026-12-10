import { createFileRoute } from "@tanstack/react-router"
import { ComitesPage } from "@/components/comites/comites-page"

export const Route = createFileRoute("/_layout/comites")({
  component: ComitesPage,
})
