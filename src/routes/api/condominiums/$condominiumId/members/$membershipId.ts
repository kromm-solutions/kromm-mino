import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  revokeCondominiumMember,
  updateCondominiumMemberRole,
} from "@server/modules/condominiums/service"
import { updateCondominiumMemberRoleSchema } from "@server/modules/condominiums/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/members/$membershipId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.membershipId).success
        ) {
          return jsonError("Membership not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(
          request,
          updateCondominiumMemberRoleSchema
        )
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid member role.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateCondominiumMemberRole(
          params.condominiumId,
          params.membershipId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot update this membership role.", 403)
        }
        if (result.kind === "last-owner") {
          return jsonError(
            "Assign another owner before changing the last owner role.",
            409
          )
        }
        return Response.json({ data: result.membership })
      },
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.membershipId).success
        ) {
          return jsonError("Membership not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await revokeCondominiumMember(
          params.condominiumId,
          params.membershipId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot revoke this membership.", 403)
        }
        if (result.kind === "last-owner") {
          return jsonError(
            "Assign another owner before removing the last owner.",
            409
          )
        }
        return new Response(null, { status: 204 })
      },
    },
  },
})
