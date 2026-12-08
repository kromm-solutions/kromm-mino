import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { resendCondominiumInvitation } from "@server/modules/invitations/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/invitations/$invitationId/resend"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.invitationId).success
        ) {
          return jsonError("Invitation not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await resendCondominiumInvitation(
          params.condominiumId,
          params.invitationId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Invitation not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot resend this invitation.", 403)
        }
        if (result.kind === "expired") {
          return jsonError(
            "This invitation has expired. Create a new one.",
            410
          )
        }
        if (result.kind === "delivery-update-failed") {
          return jsonError(
            "Could not save the invitation delivery result.",
            500
          )
        }
        return Response.json({ data: result.invitation })
      },
    },
  },
})
