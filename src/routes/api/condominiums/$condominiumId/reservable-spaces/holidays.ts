import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createHoliday,
  listHolidays,
} from "@server/modules/reservations/service"
import { createHolidaySchema } from "@server/modules/reservations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservable-spaces/holidays"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listHolidays(params.condominiumId, session.user.id)
        if (!result) return jsonError("Condominium not found.", 404)
        if (result.kind === "forbidden") {
          return jsonError("This account cannot use reservations.", 403)
        }
        return Response.json({ data: result.holidays })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createHolidaySchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid holiday data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createHoliday(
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
          return jsonError("A holiday is already defined for this date.", 409)
        }
        return Response.json({ data: result.holiday }, { status: 201 })
      },
    },
  },
})
