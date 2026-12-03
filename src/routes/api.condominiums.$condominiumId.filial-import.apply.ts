import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { applyFilialImport } from "@server/modules/filial-import/service"
import { applyFilialImportSchema } from "@server/modules/filial-import/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/filial-import/apply"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, applyFilialImportSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid import confirmation.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await applyFilialImport(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "invalid-preview") {
          return jsonError("The import preview is invalid.", 422)
        }
        if (result.kind === "expired-preview") {
          return jsonError(
            "The import preview expired. Create a new preview.",
            409
          )
        }
        if (result.kind === "stale-preview") {
          return jsonError(
            "Filials changed after preview. Create a new preview.",
            409
          )
        }
        return Response.json({ data: result })
      },
    },
  },
})
