import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { addRequestComment } from "@server/modules/requests/service"
import { createRequestCommentSchema } from "@server/modules/requests/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/requests/$requestId/comments"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.requestId).success
        ) {
          return jsonError("Request not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createRequestCommentSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid comment.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const comment = await addRequestComment(
          params.condominiumId,
          params.requestId,
          session.user.id,
          body.data
        )
        if (!comment) return jsonError("Request not found.", 404)
        return Response.json({ data: comment }, { status: 201 })
      },
    },
  },
})
