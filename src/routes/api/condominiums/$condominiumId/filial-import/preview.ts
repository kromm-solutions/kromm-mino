import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { previewFilialImport } from "@server/modules/filial-import/service"

const maximumFileBytes = 10 * 1024 * 1024

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/filial-import/preview"
)({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        let form: FormData
        try {
          form = await request.formData()
        } catch {
          return jsonError("A multipart XLSX file is required.", 400)
        }
        const file = form.get("file")
        if (!(file instanceof File)) {
          return jsonError("A multipart XLSX file is required.", 400)
        }
        if (
          file.size === 0 ||
          file.size > maximumFileBytes ||
          !file.name.toLocaleLowerCase().endsWith(".xlsx")
        ) {
          return jsonError("Select a non-empty XLSX file up to 10 MB.", 422)
        }

        const result = await previewFilialImport(
          params.condominiumId,
          session.user.id,
          file.name,
          new Uint8Array(await file.arrayBuffer())
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "invalid-file") {
          return jsonError(result.message, 422)
        }
        if (result.kind === "invalid-rows") {
          return Response.json({ data: result }, { status: 422 })
        }
        return Response.json({ data: result })
      },
    },
  },
})
