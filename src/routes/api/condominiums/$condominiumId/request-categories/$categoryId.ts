import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { updateRequestCategory } from "@server/modules/requests/categories.service"
import { updateRequestCategorySchema } from "@server/modules/requests/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/request-categories/$categoryId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.categoryId).success
        ) {
          return jsonError("Category not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateRequestCategorySchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid request category.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateRequestCategory(
          params.condominiumId,
          params.categoryId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Category not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.category })
      },
    },
  },
})
