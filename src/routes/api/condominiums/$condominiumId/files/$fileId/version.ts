import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { saveFileVersion } from "@server/modules/archivos/service"
import {
  MAX_SINGLE_UPLOAD_BYTES,
  saveVersionJsonSchema,
} from "@server/modules/archivos/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/files/$fileId/version"
)({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.fileId).success
        ) {
          return jsonError("File not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const contentType =
          request.headers.get("content-type")?.toLowerCase() ?? ""

        let bytes: Uint8Array
        let mimeType: string | null = null

        if (contentType.includes("multipart/form-data")) {
          let form: FormData
          try {
            form = await request.formData()
          } catch {
            return jsonError("A valid multipart file is required.", 400)
          }
          const file = form.get("file")
          if (!(file instanceof File)) {
            return jsonError("A file payload is required.", 422)
          }
          if (file.size === 0 || file.size > MAX_SINGLE_UPLOAD_BYTES) {
            return jsonError(
              "El archivo debe ser no vacío y medir hasta 25 MB.",
              422
            )
          }
          bytes = new Uint8Array(await file.arrayBuffer())
          mimeType = file.type || null
        } else {
          const body = await parseJsonBody(request, saveVersionJsonSchema)
          if (!body) return jsonError("A valid JSON body is required.", 400)
          if (!body.success) {
            return Response.json(
              { error: "Invalid document payload.", issues: body.error.issues },
              { status: 422 }
            )
          }
          bytes = new TextEncoder().encode(body.data.content)
          mimeType = body.data.mimeType ?? null
        }

        const result = await saveFileVersion(
          params.condominiumId,
          session.user.id,
          params.fileId,
          { bytes, mimeType }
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
        if (result.kind === "not-a-file") {
          return jsonError("Only files support version updates.", 422)
        }
        if (result.kind === "trashed") {
          return jsonError(
            "Restaura el archivo de la papelera antes de guardar una versión.",
            422
          )
        }
        if (result.kind === "quota-exceeded") {
          return jsonError(
            "Se superó el límite de almacenamiento del condominio.",
            422
          )
        }
        return Response.json({ data: result.item })
      },
    },
  },
})
