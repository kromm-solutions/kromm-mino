import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createReservation,
  listReservations,
} from "@server/modules/reservations/service"
import { createReservationSchema } from "@server/modules/reservations/validation"

export const Route = createFileRoute(
  "/api/condominiums/$condominiumId/reservations"
)({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const result = await listReservations(
          params.condominiumId,
          session.user.id
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("This account cannot use reservations.", 403)
        }
        return Response.json({ data: result.reservations })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, createReservationSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid reservation data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createReservation(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError(
            "Only active residents can request a reservation.",
            403
          )
        }
        if (result.kind === "unit-not-assigned") {
          return jsonError(
            "The selected unit is not assigned to this resident.",
            403
          )
        }
        if (result.kind === "space-not-found") {
          return jsonError("Space not found in this condominium.", 404)
        }
        if (result.kind === "space-inactive") {
          return jsonError("This space is not accepting reservations.", 409)
        }
        if (result.kind === "policy-not-found") {
          return jsonError("Space policy is unavailable.", 409)
        }
        if (result.kind === "policy-changed") {
          return Response.json(
            {
              error:
                "The reservation policy changed. Review and accept the current terms.",
              currentPolicy: {
                version: result.policyVersion,
                terms: result.terms,
              },
            },
            { status: 409 }
          )
        }
        if (result.kind === "start-in-past") {
          return jsonError("Reservation start must be in the future.", 422)
        }
        if (result.kind === "invalid-duration") {
          return jsonError("Reservation duration must use whole minutes.", 422)
        }
        if (result.kind === "duration-out-of-range") {
          return jsonError(
            "Reservation duration is outside the space policy.",
            422
          )
        }
        if (result.kind === "capacity-exceeded") {
          return jsonError(
            "Attendee count exceeds the configured capacity.",
            422
          )
        }
        if (result.kind === "crosses-day-boundary") {
          return jsonError("Reservations must stay within one local day.", 422)
        }
        if (result.kind === "schedule-unavailable") {
          return jsonError(
            "The space is closed or marked for free use then.",
            409
          )
        }
        if (result.kind === "outside-hours") {
          return jsonError("The selected time is outside opening hours.", 422)
        }
        if (result.kind === "invalid-time-block") {
          return jsonError("Select an available reservation block.", 422)
        }
        if (result.kind === "holiday-blocked") {
          return jsonError("Reservations are blocked on this holiday.", 409)
        }
        if (result.kind === "branch-day-limit") {
          return jsonError(
            "This unit reached its daily reservation limit.",
            409
          )
        }
        if (result.kind === "branch-week-limit") {
          return jsonError(
            "This unit reached its weekly reservation limit.",
            409
          )
        }
        if (result.kind === "branch-year-limit") {
          return jsonError(
            "This unit reached its yearly reservation limit.",
            409
          )
        }
        if (result.kind === "slot-limit") {
          return jsonError(
            "This reservation block reached its booking limit.",
            409
          )
        }
        if (result.kind === "minimum-gap") {
          return jsonError(
            "The configured waiting time between starts applies.",
            409
          )
        }
        if (result.kind === "concurrent-capacity") {
          return jsonError(
            "The configured concurrent capacity would be exceeded.",
            409
          )
        }
        if (result.kind === "time-conflict") {
          return jsonError(
            "The selected time overlaps another reservation.",
            409
          )
        }
        return Response.json({ data: result.reservation }, { status: 201 })
      },
    },
  },
})
