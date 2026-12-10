import { createFileRoute } from "@tanstack/react-router"
import { ChecklistsPage } from "@/features/checklists"

export const Route = createFileRoute("/_layout/checklists")({
  component: ChecklistsPage,
})
