import { createFileRoute } from "@tanstack/react-router"
import { ModulePage } from "@/components/app-shell/module-page"

export const Route = createFileRoute("/_layout/configuracion")({
  component: () => <ModulePage section="configuracion" />,
})
