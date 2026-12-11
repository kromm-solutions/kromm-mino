import { createFileRoute } from "@tanstack/react-router"
import { MensajeriaPage } from "@/features/mensajeria"

export const Route = createFileRoute("/_layout/mensajeria")({
  component: MensajeriaPage,
})
