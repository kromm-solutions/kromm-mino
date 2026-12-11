import { createFileRoute } from "@tanstack/react-router"
import { FilialesPage } from "@/features/filiales"

export const Route = createFileRoute("/_layout/filiales")({
  component: FilialesPage,
})
