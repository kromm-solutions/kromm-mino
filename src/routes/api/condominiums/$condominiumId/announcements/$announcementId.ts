import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  getAnnouncement,
  updateAnnouncement,
} from "@server/modules/announcements/service"
import { updateAnnouncementSchema } from "@server/modules/announcements/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/announcements/$announcementId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.announcementId).success
        ) {
          return jsonError("Announcement not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const announcement = await getAnnouncement(
          params.condominiumId,
          params.announcementId,
          session.user.id
        )
        if (!announcement) return jsonError("Announcement not found.", 404)
        return Response.json({ data: announcement })
      },
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.announcementId).success
        ) {
          return jsonError("Announcement not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateAnnouncementSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid announcement update.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await updateAnnouncement(
          params.condominiumId,
          params.announcementId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Announcement not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "already-archived") {
          return jsonError("Archived announcements cannot be edited.", 409)
        }
        if (result.kind === "invalid-schedule") {
          return jsonError("Expiration must be later than publication.", 422)
        }
        return Response.json({ data: result.announcement })
      },
    },
  },
})
