import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import {
  addCondominiumMember,
  listCondominiumMembers,
} from "@server/modules/condominiums/service"
import { addCondominiumMemberSchema } from "@server/modules/condominiums/validation"
import { jsonError, parseJsonBody } from "@/api/http"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/members"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listCondominiumMembers(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.members, seats: result.seats })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, addCondominiumMemberSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid member data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await addCondominiumMember(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot assign that membership role.", 403)
        }
        if (result.kind === "user-not-found") {
          return Response.json(
            {
              error: "This account is not registered.",
              code: "account-not-found",
            },
            { status: 404 }
          )
        }
        if (result.kind === "already-member") {
          return jsonError("This account is already a member.", 409)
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
        return Response.json({ data: result.membership }, { status: 201 })
      },
    },
  },
})
