import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { listCondominiumMemberUnits } from "@server/modules/units/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/members/$membershipId/units"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.membershipId).success
        ) {
          return jsonError("Membership not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listCondominiumMemberUnits(
          params.condominiumId,
          params.membershipId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.assignments })
      },
    },
  },
})
