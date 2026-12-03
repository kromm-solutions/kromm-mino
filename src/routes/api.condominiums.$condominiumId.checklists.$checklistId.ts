import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  archiveChecklist,
  createDraftVersion,
  getChecklist,
} from "@server/modules/checklists/service"
import { checklistDraftSchema } from "@server/modules/checklists/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists/$checklistId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.checklistId).success
        ) {
          return jsonError("Checklist not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const result = await getChecklist(
          params.condominiumId,
          params.checklistId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Checklist access required.", 403)
        }
        return Response.json({ data: result.checklist })
      },
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.checklistId).success
        ) {
          return jsonError("Checklist not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const body = await parseJsonBody(request, checklistDraftSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid checklist draft.", issues: body.error.issues },
            { status: 422 }
          )
        }
        const result = await createDraftVersion(
          params.condominiumId,
          params.checklistId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        return Response.json({ data: result.version }, { status: 201 })
      },
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.checklistId).success
        ) {
          return jsonError("Checklist not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const result = await archiveChecklist(
          params.condominiumId,
          params.checklistId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Checklist not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        return Response.json({ data: { archived: true } })
      },
    },
  },
})
