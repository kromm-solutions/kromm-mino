import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { updateReservation } from "@server/modules/reservations/service"
import { updateReservationSchema } from "@server/modules/reservations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservations/$reservationId"
)({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (
          !z.uuid().safeParse(params.condominiumId).success ||
          !z.uuid().safeParse(params.reservationId).success
        ) {
          return jsonError("Reservation not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, updateReservationSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid reservation update.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateReservation(
          params.condominiumId,
          params.reservationId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Reservation not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError(
            "This account cannot perform that reservation action.",
            403
          )
        }
        if (result.kind === "invalid-transition") {
          return jsonError(
            "That reservation status transition is not allowed.",
            409
          )
        }
        if (result.kind === "reservation-started") {
          return jsonError("This reservation can no longer be cancelled.", 409)
        }
        if (result.kind === "time-conflict") {
          return jsonError(
            "The reservation overlaps another active booking.",
            409
          )
        }
        return Response.json({ data: result.reservation })
      },
    },
  },
})
