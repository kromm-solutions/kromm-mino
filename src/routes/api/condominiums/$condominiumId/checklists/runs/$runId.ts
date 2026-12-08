import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { getRun } from "@server/modules/checklists/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists/runs/$runId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.runId).success
        ) {
          return jsonError("Checklist run not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const result = await getRun(
          params.condominiumId,
          params.runId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist run not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Checklist access required.", 403)
        }
        return Response.json({ data: { ...result.run, tasks: result.tasks } })
      },
    },
  },
})
