import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { createPlan, isPlatformAdmin } from "@server/modules/plans/service"
import { createPlanSchema } from "@server/modules/plans/validation"

export const Route = createFileRoute("/api/platform/plans")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        if (!(await isPlatformAdmin(session.user.id))) {
          return jsonError("Platform administrator access required.", 403)
        }

        const body = await parseJsonBody(request, createPlanSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid plan data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createPlan(body.data)
        if (result.kind === "duplicate-code") {
          return jsonError("Ya existe un plan con ese código.", 409)
        }
        return Response.json({ data: result.plan }, { status: 201 })
      },
    },
  },
})
