import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { replaceSchedule } from "@server/modules/reservations/service"
import { replaceScheduleSchema } from "@server/modules/reservations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservable-spaces/$spaceId/schedule"
)({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, replaceScheduleSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid weekly schedule.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await replaceSchedule(
          params.condominiumId,
          params.spaceId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Space not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "invalid-block-layout") {
          return jsonError(
            "Daily blocks must match the space's hourly or predefined block mode.",
            422
          )
        }
        if (result.kind === "policy-not-found") {
          return jsonError("Current space policy was not found.", 409)
        }
        return Response.json({ data: result })
      },
    },
  },
})
