import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createCondominiumInvitation,
  listCondominiumInvitations,
} from "@server/modules/invitations/service"
import { createInvitationSchema } from "@server/modules/invitations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/invitations"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listCondominiumInvitations(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({
          data: result.invitations,
          seats: result.seats,
        })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createInvitationSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid invitation data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createCondominiumInvitation(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot invite that membership role.", 403)
        }
        if (result.kind === "account-exists") {
          return Response.json(
            {
              error: "The account is registered; add it as an existing member.",
              code: "account-exists",
            },
            { status: 409 }
          )
        }
        if (result.kind === "role-conflict") {
          return jsonError(
            "An active invitation already exists with a different role. Revoke it before changing the role.",
            409
          )
        }
        if (result.kind === "invite-conflict") {
          return jsonError("An active invitation already exists.", 409)
        }
        if (result.kind === "seat-limit-reached") {
          return Response.json(
            {
              error: `Este condominio alcanzó el límite de asientos de su plan (${result.seats.usedSeats}/${result.seats.seatLimit}).`,
              code: "seat-limit-reached",
              seats: result.seats,
            },
            { status: 409 }
          )
        }
        if (result.kind === "delivery-update-failed") {
          return jsonError(
            "Could not save the invitation delivery result.",
            500
          )
        }
        return Response.json({ data: result.invitation }, { status: 201 })
      },
    },
  },
})
