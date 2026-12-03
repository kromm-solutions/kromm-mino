import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createMailingList,
  listMailingLists,
  updateMailingList,
} from "@server/modules/messaging/lists"
import {
  createMailingListSchema,
  updateMailingListSchema,
} from "@server/modules/messaging/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/mailing-lists"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listMailingLists(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        return Response.json({ data: result.lists })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createMailingListSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid mailing list.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createMailingList(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "inactive-resident") {
          return jsonError("Every recipient must be an active resident.", 422)
        }
        if (result.kind === "invalid-unit-membership") {
          return jsonError(
            "A unit assignment does not belong to that resident.",
            422
          )
        }
        if (result.kind === "duplicate-member") {
          return jsonError("A resident/unit pair cannot appear twice.", 422)
        }
        return Response.json({ data: result.list }, { status: 201 })
      },
      PATCH: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateMailingListSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid mailing list update.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await updateMailingList(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Mailing list not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "stale-version") {
          return jsonError(
            "The mailing list changed; load its current version.",
            409
          )
        }
        if (result.kind === "archived") {
          return jsonError("Archived mailing lists cannot be edited.", 409)
        }
        if (result.kind === "inactive-resident") {
          return jsonError("Every recipient must be an active resident.", 422)
        }
        if (result.kind === "invalid-unit-membership") {
          return jsonError(
            "A unit assignment does not belong to that resident.",
            422
          )
        }
        if (result.kind === "duplicate-member") {
          return jsonError("A resident/unit pair cannot appear twice.", 422)
        }
        return Response.json({ data: result.list })
      },
    },
  },
})
