import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createRequestCategory,
  listRequestCategories,
} from "@server/modules/requests/categories.service"
import { createRequestCategorySchema } from "@server/modules/requests/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/request-categories"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const data = await listRequestCategories(
          params.condominiumId,
          session.user.id
        )
        if (!data) return jsonError("Condominium not found.", 404)
        return Response.json({ data })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createRequestCategorySchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid request category.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createRequestCategory(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "duplicate") {
          return jsonError("A category with that name already exists.", 409)
        }
        return Response.json({ data: result.category }, { status: 201 })
      },
    },
  },
})
