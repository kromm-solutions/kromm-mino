import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  confirmMessageCampaign,
  listMessageCampaigns,
} from "@server/modules/messaging/campaigns"
import {
  confirmMessageSchema,
  idempotencyKeySchema,
} from "@server/modules/messaging/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/messages"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listMessageCampaigns(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        return Response.json({ data: result.campaigns })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const idempotencyKey = idempotencyKeySchema.safeParse(
          request.headers.get("Idempotency-Key")
        )
        if (!idempotencyKey.success) {
          return jsonError("A valid Idempotency-Key header is required.", 400)
        }

        const body = await parseJsonBody(request, confirmMessageSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid message confirmation.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await confirmMessageCampaign(
          params.condominiumId,
          session.user.id,
          { ...body.data, idempotencyKey: idempotencyKey.data }
        )
        if (result.kind === "not-found") {
          return jsonError("Preview not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "stale-preview") {
          return jsonError(
            "Recipients or content changed; create a new preview.",
            409
          )
        }
        if (result.kind === "preview-used") {
          return Response.json(
            {
              error: "This preview has already been confirmed.",
              campaignId: result.campaign?.id,
            },
            { status: 409 }
          )
        }
        if (result.kind === "idempotency-conflict") {
          return jsonError(
            "This Idempotency-Key was used for another request.",
            409
          )
        }
        return Response.json(
          { data: result.campaign, idempotent: result.kind === "idempotent" },
          { status: result.kind === "idempotent" ? 200 : 201 }
        )
      },
    },
  },
})
