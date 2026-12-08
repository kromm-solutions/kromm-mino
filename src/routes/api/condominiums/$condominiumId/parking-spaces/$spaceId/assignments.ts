import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createParkingAssignment,
  listParkingAssignments,
} from "@server/modules/parking/service"
import { createParkingAssignmentSchema } from "@server/modules/parking/validation"
import { z } from "zod"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/parking-spaces/$spaceId/assignments"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Parking space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listParkingAssignments(
          params.condominiumId,
          params.spaceId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Parking space not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Manager access required.", 403)
        }
        return Response.json({ data: result.assignments })
      },
      POST: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.spaceId).success
        ) {
          return jsonError("Parking space not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createParkingAssignmentSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            {
              error: "Invalid parking assignment data.",
              issues: body.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await createParkingAssignment(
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
        if (result.kind === "filial-not-found") {
          return jsonError("Filial not found in this condominium.", 404)
        }
        if (result.kind === "out-of-service") {
          return jsonError("This parking space is out of service.", 409)
        }
        if (result.kind === "invalid-period") {
          return jsonError("Assignment end must be after its start.", 422)
        }
        if (result.kind === "conflict") {
          return jsonError(
            "The parking space is already assigned for that period.",
            409
          )
        }
        return Response.json({ data: result.assignment }, { status: 201 })
      },
    },
  },
})
