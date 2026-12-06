import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  isPlatformAdmin,
  updateCondominiumPlan,
} from "@server/modules/plans/service"
import { updateCondominiumPlanSchema } from "@server/modules/plans/validation"

export const Route = createFileRoute(
  "/api/platform/condominiums/$condominiumId/plan"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        if (!(await isPlatformAdmin(session.user.id))) {
          return jsonError("Platform administrator access required.", 403)
        }

        const body = await parseJsonBody(request, updateCondominiumPlanSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid condominium plan data.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await updateCondominiumPlan(
          params.condominiumId,
          body.data
        )
        if (result.kind === "plan-not-found") {
          return jsonError("Selected plan does not exist.", 404)
        }
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        return Response.json({ data: result.seats })
      },
    },
  },
})
