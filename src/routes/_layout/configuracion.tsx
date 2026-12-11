import { createFileRoute } from "@tanstack/react-router"
import { SettingsPage } from "@/features/settings"

export const Route = createFileRoute("/_layout/configuracion")({
  component: SettingsPage,
})
