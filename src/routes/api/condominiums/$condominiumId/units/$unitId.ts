import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { updateUnit } from "@server/modules/units/service"
import { updateUnitSchema } from "@server/modules/units/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/units/$unitId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.unitId).success
        ) {
          return jsonError("Unit not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateUnitSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid unit data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateUnit(
          params.condominiumId,
          params.unitId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Unit not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "duplicate") {
          return jsonError(
            "A unit with this code or location already exists.",
            409
          )
        }
        return Response.json({ data: result.unit })
      },
    },
  },
})
