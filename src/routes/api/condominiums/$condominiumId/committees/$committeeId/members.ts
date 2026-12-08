import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  addCommitteeMember,
  listCommitteeMembers,
  revokeCommitteeMember,
} from "@server/modules/committees/service"
import {
  addCommitteeMemberSchema,
  revokeCommitteeMemberSchema,
} from "@server/modules/committees/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/committees/$committeeId/members"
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

        const result = await listCommitteeMembers(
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
        return Response.json({ data: result.members })
      },
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.committeeId).success
        ) {
          return jsonError("Committee not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, addCommitteeMemberSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid committee member data.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await addCommitteeMember(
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
        if (result.kind === "archived") {
          return jsonError("Archived committees cannot receive members.", 409)
        }
        if (result.kind === "owner-membership-not-found") {
          return jsonError(
            "Only an active unit owner in this condominium can join.",
            404
          )
        }
        if (result.kind === "membership-overlap") {
          return jsonError(
            "This owner already has an overlapping membership period.",
            409
          )
        }
        return Response.json({ data: result.membership }, { status: 201 })
      },
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.committeeId).success
        ) {
          return jsonError("Committee not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, revokeCommitteeMemberSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid membership reference.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await revokeCommitteeMember(
          params.condominiumId,
          params.committeeId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Committee membership not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "already-revoked") {
          return jsonError(
            "Committee membership has already been revoked.",
            409
          )
        }
        return Response.json({ data: result.membership })
      },
    },
  },
})
