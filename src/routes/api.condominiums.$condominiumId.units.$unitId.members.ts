import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  assignUnitMember,
  listUnitMembers,
} from "@server/modules/units/service"
import { assignUnitMemberSchema } from "@server/modules/units/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/units/$unitId/members"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.unitId).success
        ) {
          return jsonError("Unit not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listUnitMembers(
          params.condominiumId,
          params.unitId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Unit not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.members })
      },
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.unitId).success
        ) {
          return jsonError("Unit not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, assignUnitMemberSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid unit member data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await assignUnitMember(
          params.condominiumId,
          params.unitId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Unit or condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("You cannot assign that unit role.", 403)
        }
        if (result.kind === "member-not-found") {
          return jsonError("Add the account to the condominium first.", 404)
        }
        if (result.kind === "already-assigned") {
          return jsonError("This member is already assigned to the unit.", 409)
        }
        return Response.json({ data: result.unitMembership }, { status: 201 })
      },
    },
  },
})
