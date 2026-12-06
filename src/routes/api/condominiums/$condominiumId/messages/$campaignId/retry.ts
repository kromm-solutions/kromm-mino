import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import {
  getMessageCampaign,
  retryFailedRecipients,
} from "@server/modules/messaging/campaigns"
import { idempotencyKeySchema } from "@server/modules/messaging/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/messages/$campaignId/retry"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.campaignId).success
        ) {
          return jsonError("Message not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const idempotencyKey = idempotencyKeySchema.safeParse(
          request.headers.get("Idempotency-Key")
        )
        if (!idempotencyKey.success) {
          return jsonError("A valid Idempotency-Key header is required.", 400)
        }

        const result = await retryFailedRecipients(
          params.condominiumId,
          session.user.id,
          params.campaignId,
          idempotencyKey.data
        )
        if (result.kind === "not-found") {
          return jsonError("Message not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "no-failed-recipients") {
          return jsonError(
            "This message has no failed recipients to retry.",
            409
          )
        }
        if (result.kind === "already-retried") {
          return jsonError(
            "These failed recipients already have a retry campaign.",
            409
          )
        }
        if (result.kind === "idempotency-conflict") {
          return jsonError(
            "This Idempotency-Key was used for another request.",
            409
          )
        }
        if (result.kind === "retry-conflict") {
          return jsonError("These recipients are already being retried.", 409)
        }
        const recipientCount =
          "recipientCount" in result
            ? result.recipientCount
            : await getMessageCampaign(
                params.condominiumId,
                session.user.id,
                result.campaign.id
              ).then((detail) =>
                detail.kind === "ok" ? detail.recipients.length : 0
              )
        return Response.json(
          {
            data: { ...result.campaign, recipientCount },
            idempotent: result.kind === "idempotent",
          },
          { status: result.kind === "idempotent" ? 200 : 201 }
        )
      },
    },
  },
})
