import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { revokeCondominiumMember } from "@server/modules/condominiums/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/members/$membershipId"
)({
  server: {
    handlers: {
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.membershipId).success
        ) {
          return jsonError("Membership not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await revokeCondominiumMember(
          params.condominiumId,
          params.membershipId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot revoke this membership.", 403)
        }
        if (result.kind === "last-owner") {
          return jsonError(
            "Assign another owner before removing the last owner.",
            409
          )
        }
        return new Response(null, { status: 204 })
      },
    },
  },
})
