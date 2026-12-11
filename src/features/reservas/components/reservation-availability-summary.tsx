import type { Availability, ReservableSpace } from "../services/reservas-api"
import { formatReservationTime } from "../lib/reservation-time"

type ReservationPolicy = NonNullable<ReservableSpace["policy"]>

export function ReservationAvailabilitySummary({
  policy,
  schedule,
  holidays,
  busyPeriods,
  loading,
  error,
  candidateSlotCount,
}: {
  policy: ReservationPolicy
  schedule: Availability["schedule"][number] | undefined
  holidays: Availability["holidays"]
  busyPeriods: Availability["busyPeriods"]
  loading: boolean
  error: string | null
  candidateSlotCount: number
}) {
  return (
    <div className="grid gap-1 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
      <p>
        {loading
          ? "Consultando disponibilidad…"
          : schedule?.mode === "closed"
            ? "El espacio figura cerrado este día."
            : schedule?.mode === "free_use"
              ? "Este día está marcado para uso libre."
              : schedule?.opensAt && schedule.closesAt
                ? `Horario: ${schedule.opensAt.slice(0, 5)}–${schedule.closesAt.slice(0, 5)} (${policy.timezone})`
                : "No se encontró un horario para este día."}
      </p>
      {error && <p>{error}</p>}
      {!loading &&
        !error &&
        schedule?.mode === "available" &&
        candidateSlotCount === 0 && (
          <p>No quedan horarios disponibles para esta fecha.</p>
        )}
      {holidays.map((holiday) => (
        <p key={holiday.day}>Feriado: {holiday.name}</p>
      ))}
      {busyPeriods.length > 0 && (
        <p>
          Reservas existentes:{" "}
          {busyPeriods
            .map(
              (booking) =>
                `${formatReservationTime(booking.startAt, policy.timezone)}–${formatReservationTime(booking.endAt, policy.timezone)}`
            )
            .join(", ")}
        </p>
      )}
      <p>
        Duración permitida: {policy.minDurationMinutes}–
        {policy.maxDurationMinutes} min · Máximo {policy.maxPeople} personas
      </p>
    </div>
  )
}
