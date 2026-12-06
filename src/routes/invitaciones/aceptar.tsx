import { createFileRoute } from "@tanstack/react-router"
import { InvitationAcceptPage } from "@/components/auth/invitation-accept-page"

export const Route = createFileRoute("/invitaciones/aceptar")({
  component: InvitationAcceptPage,
})
