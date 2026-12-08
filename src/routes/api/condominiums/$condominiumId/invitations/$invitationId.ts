import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { revokeCondominiumInvitation } from "@server/modules/invitations/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/invitations/$invitationId"
)({
  server: {
    handlers: {
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.invitationId).success
        ) {
          return jsonError("Invitation not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await revokeCondominiumInvitation(
          params.condominiumId,
          params.invitationId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Invitation not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot revoke this invitation.", 403)
        }
        return Response.json({ data: null })
      },
    },
  },
})
