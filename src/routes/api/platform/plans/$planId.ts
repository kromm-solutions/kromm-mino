import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { isPlatformAdmin, updatePlan } from "@server/modules/plans/service"
import { updatePlanSchema } from "@server/modules/plans/validation"

export const Route = createFileRoute("/api/platform/plans/$planId")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.planId).success) {
          return jsonError("Plan not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        if (!(await isPlatformAdmin(session.user.id))) {
          return jsonError("Platform administrator access required.", 403)
        }

        const body = await parseJsonBody(request, updatePlanSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid plan data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updatePlan(params.planId, body.data)
        if (result.kind === "not-found") {
          return jsonError("Plan not found.", 404)
        }
        return Response.json({ data: result.plan })
      },
    },
  },
})
