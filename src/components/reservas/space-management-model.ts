import type { SpacePolicyInput } from "@/components/reservas/reservas-api"

export const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
]

export type DaySetup = {
  dayOfWeek: number
  isOpen: boolean
  opensAt: string
  closesAt: string
  blocks: string
}

export const initialDays = (): DaySetup[] =>
  weekdays.map((_, index) => ({
    dayOfWeek: index + 1,
    isOpen: false,
    opensAt: "08:00",
    closesAt: "20:00",
    blocks: "",
  }))

export function defaultPolicy(): SpacePolicyInput {
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    blockMode: "hourly",
    minDurationMinutes: 60,
    maxDurationMinutes: 240,
    maxPeople: 30,
    physicalCapacity: 30,
    maxConcurrentPeople: 30,
    maxReservationsPerBranchPerDay: 1,
    maxReservationsPerBranchPerWeek: 2,
    maxReservationsPerYear: 12,
    minMinutesBetweenStarts: 60,
    maxReservationsPerSlot: 1,
    requiresApproval: true,
    allowHolidayBookings: false,
    terms: "",
  }
}

export function parseBlocks(value: string) {
  if (!value.trim()) return []
  return value.split(",").map((entry) => {
    const match = entry
      .trim()
      .match(/^([01]\d|2[0-3]):[0-5]\d\s*-\s*([01]\d|2[0-3]):[0-5]\d$/)
    if (!match)
      throw new Error(
        "Usa bloques con formato 09:00-10:00, separados por coma."
      )
    const [opensAt, closesAt] = entry.trim().split(/\s*-\s*/)
    if (opensAt >= closesAt)
      throw new Error("Cada bloque debe terminar después de su hora de inicio.")
    return { opensAt, closesAt }
  })
}
