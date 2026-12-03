import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { updateRequestStatus } from "@server/modules/requests/service"
import { updateRequestSchema } from "@server/modules/requests/validation"
import { jsonError, parseJsonBody } from "@/api/http"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/requests/$requestId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.requestId).success
        ) {
          return jsonError("Request not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateRequestSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid request status.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const updatedRequest = await updateRequestStatus(
          params.condominiumId,
          params.requestId,
          session.user.id,
          body.data
        )
        if (!updatedRequest) return jsonError("Request not found.", 404)
        return Response.json({ data: updatedRequest })
      },
    },
  },
})
