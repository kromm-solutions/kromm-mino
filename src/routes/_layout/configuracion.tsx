import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { SettingsDialog } from "@/components/app-shell/settings-dialog"

export const Route = createFileRoute("/_layout/configuracion")({
  component: SettingsRoute,
})

function SettingsRoute() {
  const navigate = useNavigate()

  return (
    <SettingsDialog
      open
      onOpenChange={(open) => {
        if (!open) void navigate({ to: "/", replace: true })
      }}
    />
  )
}
