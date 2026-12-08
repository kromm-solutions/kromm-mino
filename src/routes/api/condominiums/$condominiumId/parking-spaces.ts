import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { listParkingDirectory } from "@server/modules/parking/service"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/parking-spaces"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listParkingDirectory(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Directory access required.", 403)
        }
        return Response.json({ data: result.spaces })
      },
    },
  },
})
