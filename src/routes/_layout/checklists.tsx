import { createFileRoute } from "@tanstack/react-router"
import { ChecklistsPage } from "@/components/checklists/checklists-page"

export const Route = createFileRoute("/_layout/checklists")({
  component: ChecklistsPage,
})
