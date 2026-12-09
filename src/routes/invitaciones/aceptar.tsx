import { createFileRoute } from "@tanstack/react-router"
import { InvitationAcceptPage } from "@/features/auth"

export const Route = createFileRoute("/invitaciones/aceptar")({
  component: InvitationAcceptPage,
})
