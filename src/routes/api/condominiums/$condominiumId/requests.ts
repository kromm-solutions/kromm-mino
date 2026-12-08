import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { createRequest, listRequests } from "@server/modules/requests/service"
import { createRequestSchema } from "@server/modules/requests/validation"
import { jsonError, parseJsonBody } from "@/api/http"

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

        const result = await createRequest(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (!result) return jsonError("Condominium not found.", 404)
        if (result.kind === "category-not-found") {
          return jsonError("Request category not found or archived.", 404)
        }
        if (result.kind === "category-forbidden") {
          return jsonError("You cannot use this request category.", 403)
        }
        if (result.kind === "unit-not-found") {
          return jsonError("Unit not found in this condominium.", 404)
        }
        if (result.kind === "unit-required") {
          return jsonError("Assign a unit before creating a request.", 422)
        }
        if (result.kind === "unit-not-assigned") {
          return jsonError(
            "You can only request service for your assigned units.",
            403
          )
        }
        return Response.json({ data: result.request }, { status: 201 })
      },
    },
  },
})
