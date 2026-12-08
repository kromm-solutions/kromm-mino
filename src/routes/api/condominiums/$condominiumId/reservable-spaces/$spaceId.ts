import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  getSpaceAvailability,
  updateSpace,
} from "@server/modules/reservations/service"
import {
  availabilityQuerySchema,
  updateSpaceSchema,
} from "@server/modules/reservations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservable-spaces/$spaceId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const url = new URL(request.url)
        const range = availabilityQuerySchema.safeParse({
          from: url.searchParams.get("from"),
          to: url.searchParams.get("to"),
        })
        if (!range.success) {
          return Response.json(
            {
              error: "Invalid availability range.",
              issues: range.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await getSpaceAvailability(
          params.condominiumId,
          params.spaceId,
          session.user.id,
          range.data
        )
        if (result.kind === "not-found") {
          return jsonError("Space not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("This account cannot use reservations.", 403)
        }
        if (result.kind === "policy-not-found") {
          return jsonError("Space policy is not configured.", 409)
        }
        return Response.json({ data: result })
      },
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateSpaceSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid space data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateSpace(
          params.condominiumId,
          params.spaceId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Space not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "invalid-policy") {
          return jsonError(
            "The minimum duration cannot exceed the maximum duration.",
            422
          )
        }
        if (result.kind === "schedule-required") {
          return jsonError(
            "Configure all seven days again before activating this policy.",
            409
          )
        }
        if (result.kind === "policy-not-found") {
          return jsonError("Current space policy was not found.", 409)
        }
        return Response.json({
          data: {
            space: result.space,
            policyChanged: result.policyChanged,
            scheduleRequired: result.policyChanged,
          },
        })
      },
    },
  },
})
