import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { createRun } from "@server/modules/checklists/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists/$checklistId/runs"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.checklistId).success
        ) {
          return jsonError("Checklist not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const result = await createRun(
          params.condominiumId,
          params.checklistId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Operational staff access required.", 403)
        }
        if (result.kind === "not-active") {
          return jsonError("Checklist has no active version.", 409)
        }
        if (result.kind === "tasks-required") {
          return jsonError("The active version has no tasks.", 409)
        }
        return Response.json(
          { data: { run: result.run, tasks: result.tasks } },
          { status: 201 }
        )
      },
    },
  },
})
