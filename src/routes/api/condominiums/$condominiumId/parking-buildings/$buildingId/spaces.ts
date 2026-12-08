import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createParkingSpace,
  listBuildingSpaces,
} from "@server/modules/parking/service"
import { createParkingSpaceSchema } from "@server/modules/parking/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/parking-buildings/$buildingId/spaces"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.buildingId).success
        ) {
          return jsonError("Building not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listBuildingSpaces(
          params.condominiumId,
          params.buildingId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Building not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.spaces })
      },
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.buildingId).success
        ) {
          return jsonError("Building not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createParkingSpaceSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid parking space data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createParkingSpace(
          params.condominiumId,
          params.buildingId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Building not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        if (result.kind === "duplicate") {
          return jsonError(
            "A space with that code already exists in this building.",
            409
          )
        }
        return Response.json({ data: result.space }, { status: 201 })
      },
    },
  },
})
