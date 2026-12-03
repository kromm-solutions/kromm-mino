import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { markRunTask } from "@server/modules/checklists/service"
import { markChecklistTaskSchema } from "@server/modules/checklists/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists/runs/$runId/tasks/$taskId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.runId).success ||
          !z.uuid().safeParse(params.taskId).success
        ) {
          return jsonError("Checklist task not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const body = await parseJsonBody(request, markChecklistTaskSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid task result.", issues: body.error.issues },
            { status: 422 }
          )
        }
        const result = await markRunTask(
          params.condominiumId,
          params.runId,
          params.taskId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found" || result.kind === "task-not-found") {
          return jsonError("Checklist task not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Operational staff access required.", 403)
        }
        if (result.kind === "run-completed") {
          return jsonError("Checklist run is already completed.", 409)
        }
        return Response.json({ data: result })
      },
    },
  },
})
