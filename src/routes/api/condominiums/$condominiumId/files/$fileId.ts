import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  deleteFilePermanently,
  getFileDetail,
  updateFileMetadata,
} from "@server/modules/archivos/service"
import { patchFileSchema } from "@server/modules/archivos/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/files/$fileId"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.fileId).success
        ) {
          return jsonError("File not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await getFileDetail(
          params.condominiumId,
          session.user.id,
          params.fileId
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "file-not-found") {
          return jsonError("File not found.", 404)
        }
        return Response.json({
          data: {
            file: result.file,
            breadcrumbs: result.breadcrumbs,
            canManage: result.canManage,
          },
        })
      },
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.fileId).success
        ) {
          return jsonError("File not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, patchFileSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid file update.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateFileMetadata(
          params.condominiumId,
          session.user.id,
          params.fileId,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "file-not-found") {
          return jsonError("File not found.", 404)
        }
        if (result.kind === "duplicate-name") {
          return jsonError(
            "Ya existe un elemento con ese nombre en la carpeta.",
            409
          )
        }
        return Response.json({ data: result.item })
      },
      DELETE: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.fileId).success
        ) {
          return jsonError("File not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await deleteFilePermanently(
          params.condominiumId,
          session.user.id,
          params.fileId
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "file-not-found") {
          return jsonError("File not found.", 404)
        }
        return Response.json({ data: { deleted: true } })
      },
    },
  },
})
