import { createFileRoute } from "@tanstack/react-router"
import { MensajeriaPage } from "@/components/mensajeria/mensajeria-page"

export const Route = createFileRoute("/_layout/mensajeria")({
  component: MensajeriaPage,
})
