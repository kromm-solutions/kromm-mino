import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { updateCondominium } from "@server/modules/condominiums/service"
import { updateCondominiumSchema } from "@server/modules/condominiums/validation"

export const Route = createFileRoute("/api/condominiums/$condominiumId")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateCondominiumSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid condominium data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateCondominium(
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
        return Response.json({ data: result.condominium })
      },
    },
  },
})
