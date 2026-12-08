import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createCommittee,
  listCommittees,
} from "@server/modules/committees/service"
import { createCommitteeSchema } from "@server/modules/committees/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/committees"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listCommittees(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.committees })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createCommitteeSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid committee data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createCommittee(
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
        if (result.kind === "active-owner-required") {
          return jsonError("Add an active unit owner before activating.", 422)
        }
        if (result.kind === "owner-membership-not-found") {
          return jsonError(
            "Every committee member must be an active unit owner in this condominium.",
            404
          )
        }
        return Response.json({ data: result.committee }, { status: 201 })
      },
    },
  },
})
