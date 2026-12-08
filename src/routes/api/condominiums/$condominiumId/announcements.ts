import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createAnnouncement,
  listAnnouncements,
} from "@server/modules/announcements/service"
import { createAnnouncementSchema } from "@server/modules/announcements/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/announcements"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const data = await listAnnouncements(
          params.condominiumId,
          session.user.id
        )
        if (!data) return jsonError("Condominium not found.", 404)
        return Response.json({ data })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createAnnouncementSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid announcement data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createAnnouncement(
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
        if (result.kind === "invalid-schedule") {
          return jsonError("Expiration must be later than publication.", 422)
        }
        return Response.json({ data: result.announcement }, { status: 201 })
      },
    },
  },
})
