import { createFileRoute } from "@tanstack/react-router"
import { FilialesPage } from "@/components/filiales/filiales-page"

export const Route = createFileRoute("/_layout/filiales")({
  component: FilialesPage,
})
