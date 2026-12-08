import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { activateDraft } from "@server/modules/checklists/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists/$checklistId/activate"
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
        const result = await activateDraft(
          params.condominiumId,
          params.checklistId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "draft-not-found") {
          return jsonError("No current draft version exists.", 409)
        }
        if (result.kind === "tasks-required") {
          return jsonError(
            "A checklist needs at least one task to activate.",
            422
          )
        }
        return Response.json({ data: result.version })
      },
    },
  },
})
