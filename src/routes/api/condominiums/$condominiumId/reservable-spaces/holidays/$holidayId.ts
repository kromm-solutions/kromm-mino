import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { removeHoliday } from "@server/modules/reservations/service"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservable-spaces/holidays/$holidayId"
)({
  server: {
    handlers: {
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.holidayId).success
        ) {
          return jsonError("Holiday not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await removeHoliday(
          params.condominiumId,
          params.holidayId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Holiday not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return new Response(null, { status: 204 })
      },
    },
  },
})
