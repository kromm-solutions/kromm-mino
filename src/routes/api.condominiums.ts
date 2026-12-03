import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/modules/auth/server/get-session"
import {
  createCondominiumForUser,
  listCondominiumsForUser,
} from "@/modules/condominiums/server/service"
import { createCondominiumSchema } from "@/modules/condominiums/server/validation"
import { jsonError, parseJsonBody } from "@/server/http"

export const Route = createFileRoute("/api/condominiums")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const condominiums = await listCondominiumsForUser(session.user.id)
        return Response.json({ data: condominiums })
      },
      POST: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createCondominiumSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid condominium data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const condominium = await createCondominiumForUser(
          session.user.id,
          body.data
        )
        return Response.json({ data: condominium }, { status: 201 })
      },
    },
  },
})
