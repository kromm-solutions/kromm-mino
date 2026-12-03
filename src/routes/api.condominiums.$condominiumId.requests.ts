import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/modules/auth/server/get-session"
import { createRequest, listRequests } from "@/modules/requests/server/service"
import { createRequestSchema } from "@/modules/requests/server/validation"
import { jsonError, parseJsonBody } from "@/server/http"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/requests"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const data = await listRequests(params.condominiumId, session.user.id)
        if (!data) return jsonError("Condominium not found.", 404)
        return Response.json({ data })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createRequestSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid request data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const createdRequest = await createRequest(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (!createdRequest) return jsonError("Condominium not found.", 404)
        return Response.json({ data: createdRequest }, { status: 201 })
      },
    },
  },
})
