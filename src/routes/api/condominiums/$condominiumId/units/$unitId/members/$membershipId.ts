import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { revokeUnitMember } from "@server/modules/units/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/units/$unitId/members/$membershipId"
)({
  server: {
    handlers: {
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.unitId).success ||
          !z.uuid().safeParse(params.membershipId).success
        ) {
          return jsonError("Unit membership not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await revokeUnitMember(
          params.condominiumId,
          params.unitId,
          params.membershipId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Unit membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot revoke this unit owner.", 403)
        }
        return new Response(null, { status: 204 })
      },
    },
  },
})
