import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { getMessageCampaign } from "@server/modules/messaging/campaigns"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/messages/$campaignId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.campaignId).success
        ) {
          return jsonError("Message not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await getMessageCampaign(
          params.condominiumId,
          session.user.id,
          params.campaignId
        )
        if (result.kind === "not-found") {
          return jsonError("Message not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        return Response.json({
          data: {
            campaign: result.campaign,
            recipients: result.recipients,
          },
        })
      },
    },
  },
})
