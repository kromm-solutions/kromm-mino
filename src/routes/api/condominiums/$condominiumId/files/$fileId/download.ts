import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { downloadFile } from "@server/modules/archivos/service"
import { sanitizeDownloadFilename } from "@server/modules/archivos/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/files/$fileId/download"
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

        const result = await downloadFile(
          params.condominiumId,
          session.user.id,
          params.fileId
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (
          result.kind === "file-not-found" ||
          result.kind === "blob-missing"
        ) {
          return jsonError("File not found.", 404)
        }

        const url = new URL(request.url)
        const disposition =
          url.searchParams.get("disposition") === "inline"
            ? "inline"
            : "attachment"
        const filename = sanitizeDownloadFilename(result.name)

        return new Response(Buffer.from(result.bytes), {
          status: 200,
          headers: {
            "content-type": result.mimeType,
            "content-length": String(result.sizeBytes),
            "content-disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`,
            "x-content-type-options": "nosniff",
            "cache-control": "private, no-store",
          },
        })
      },
    },
  },
})
