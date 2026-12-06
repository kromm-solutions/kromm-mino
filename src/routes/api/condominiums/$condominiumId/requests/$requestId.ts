import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { getRequest, updateRequest } from "@server/modules/requests/service"
import { updateRequestSchema } from "@server/modules/requests/validation"
import { jsonError, parseJsonBody } from "@/api/http"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/requests/$requestId"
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

        const result = await getRequest(
          params.condominiumId,
          params.requestId,
          session.user.id
        )
        if (!result) return jsonError("Request not found.", 404)
        return Response.json({ data: result })
      },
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

        const result = await updateRequest(
          params.condominiumId,
          params.requestId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Request not found.", 404)
        }
        if (result.kind === "assignee-not-found") {
          return jsonError(
            "Assignee must be eligible for this request category.",
            404
          )
        }
        if (result.kind === "invalid-transition") {
          return Response.json(
            {
              error: "Request status transition is not allowed.",
              from: result.from,
              to: result.to,
            },
            { status: 409 }
          )
        }
        return Response.json({ data: result.request })
      },
    },
  },
})
