import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createChecklist,
  listChecklists,
} from "@server/modules/checklists/service"
import { createChecklistSchema } from "@server/modules/checklists/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/checklists"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const result = await listChecklists(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Checklist access required.", 403)
        }
        return Response.json({ data: result.checklists })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        const body = await parseJsonBody(request, createChecklistSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid checklist.", issues: body.error.issues },
            { status: 422 }
          )
        }
        const result = await createChecklist(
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
        return Response.json(
          { data: { checklist: result.checklist, version: result.version } },
          { status: 201 }
        )
      },
    },
  },
})
