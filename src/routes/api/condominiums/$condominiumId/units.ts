import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { createUnit, listUnits } from "@server/modules/units/service"
import { createUnitSchema } from "@server/modules/units/validation"

export const Route = createFileRoute("/api/condominiums/$condominiumId/units")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listUnits(params.condominiumId, session.user.id)
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError(
            "Unit access is not available for this membership.",
            403
          )
        }
        return Response.json({ data: result.units })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createUnitSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid unit data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createUnit(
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
          return jsonError("A unit with that location already exists.", 409)
        }
        return Response.json({ data: result.unit }, { status: 201 })
      },
    },
  },
})
