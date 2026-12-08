import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { createMessagePreview } from "@server/modules/messaging/preview"
import { previewMessageSchema } from "@server/modules/messaging/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/messages/preview"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, previewMessageSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid message preview request.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await createMessagePreview(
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
        if (result.kind === "inactive-list") {
          return jsonError("The mailing list is no longer active.", 409)
        }
        if (result.kind === "inactive-template") {
          return jsonError("The template is no longer active.", 409)
        }
        return Response.json({ data: result.preview })
      },
    },
  },
})
