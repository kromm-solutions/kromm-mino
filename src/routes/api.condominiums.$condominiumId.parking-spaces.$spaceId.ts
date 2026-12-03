import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { updateParkingSpaceStatus } from "@server/modules/parking/service"
import { updateParkingSpaceStatusSchema } from "@server/modules/parking/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/parking-spaces/$spaceId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Parking space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(
          request,
          updateParkingSpaceStatusSchema
        )
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid parking space status.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await updateParkingSpaceStatus(
          params.condominiumId,
          params.spaceId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Parking space not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.space })
      },
    },
  },
})
