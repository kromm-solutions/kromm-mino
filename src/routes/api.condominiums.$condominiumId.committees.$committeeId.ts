import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  getCommittee,
  updateCommittee,
} from "@server/modules/committees/service"
import { updateCommitteeSchema } from "@server/modules/committees/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/committees/$committeeId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.committeeId).success
        ) {
          return jsonError("Committee not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await getCommittee(
          params.condominiumId,
          params.committeeId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Committee not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.committee })
      },
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.committeeId).success
        ) {
          return jsonError("Committee not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateCommitteeSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid committee update.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateCommittee(
          params.condominiumId,
          params.committeeId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Committee not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "report-permission-required") {
          return jsonError(
            "An active committee needs at least one report permission.",
            409
          )
        }
        if (result.kind === "active-owner-required") {
          return jsonError(
            "An active committee needs a current unit owner.",
            409
          )
        }
        return Response.json({ data: result.committee })
      },
    },
  },
})
