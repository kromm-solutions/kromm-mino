import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { getRequestActivity } from "@server/modules/requests/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/requests/$requestId/activity"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.requestId).success
        ) {
          return jsonError("Request not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const data = await getRequestActivity(
          params.condominiumId,
          params.requestId,
          session.user.id
        )
        if (!data) return jsonError("Request not found.", 404)
        return Response.json({ data })
      },
    },
  },
})
