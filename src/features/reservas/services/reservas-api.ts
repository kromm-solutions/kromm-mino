export type ReservationStatus =
  "pending" | "approved" | "rejected" | "expired" | "cancelled" | "completed"

export type Reservation = {
  id: string
  spaceId: string
  status: ReservationStatus
  startAt: string
  endAt: string
  attendeeCount: number
  note: string | null
  reviewNote: string | null
  createdByUserId: string
}

export type ReservationItem = {
  reservation: Reservation
  spaceName: string
  unitNumber: string
}

export type ReservableSpace = {
  id: string
  name: string
  description: string | null
  isActive: boolean
  currentPolicyVersion: number
  policy?: {
    version: number
    timezone: string
    blockMode: "hourly" | "predefined"
    minDurationMinutes: number
    maxDurationMinutes: number
    maxPeople: number
    maxReservationsPerSlot: number
    requiresApproval: boolean
    allowHolidayBookings: boolean
    terms: string
  }
}

export type ReservationUnit = {
  id: string
  building: string
  number: string
  code: string
}

export type Availability = {
  schedule: Array<{
    dayOfWeek: number
    mode: "closed" | "free_use" | "available"
    opensAt: string | null
    closesAt: string | null
    blocks?: Array<{ opensAt: string; closesAt: string }>
  }>
  holidays: Array<{ day: string; name: string }>
  busyPeriods: Array<{
    startAt: string
    endAt: string
    status: ReservationStatus
  }>
}

export type SpacePolicyInput = {
  timezone: string
  blockMode: "hourly" | "predefined"
  minDurationMinutes: number
  maxDurationMinutes: number
  maxPeople: number
  physicalCapacity: number
  maxConcurrentPeople: number
  maxReservationsPerBranchPerDay: number
  maxReservationsPerBranchPerWeek: number
  maxReservationsPerYear: number
  minMinutesBetweenStarts: number
  maxReservationsPerSlot: number
  requiresApproval: boolean
  allowHolidayBookings: boolean
  terms: string
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  })
  const payload = (await response.json()) as { data?: T; error?: string }
  if (!response.ok || payload.data === undefined) {
    throw new Error(payload.error ?? "No se pudo completar la operación.")
  }
  return payload.data
}

function condominiumPath(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export function listReservations(condominiumId: string) {
  return apiRequest<ReservationItem[]>(
    `${condominiumPath(condominiumId)}/reservations`
  )
}

export function listReservableSpaces(condominiumId: string) {
  return apiRequest<ReservableSpace[]>(
    `${condominiumPath(condominiumId)}/reservable-spaces`
  )
}

export function listReservationUnits(condominiumId: string) {
  return apiRequest<ReservationUnit[]>(
    `${condominiumPath(condominiumId)}/units`
  )
}

export function getAvailability(
  condominiumId: string,
  spaceId: string,
  from: string,
  to: string
) {
  const query = new URLSearchParams({ from, to })
  return apiRequest<Availability>(
    `${condominiumPath(condominiumId)}/reservable-spaces/${encodeURIComponent(spaceId)}?${query}`
  )
}

export function createReservation(
  condominiumId: string,
  input: {
    spaceId: string
    unitId: string
    startAt: string
    endAt: string
    attendeeCount: number
    acceptedPolicyVersion: number
    acceptTerms: true
    note?: string | null
  }
) {
  return apiRequest<Reservation>(
    `${condominiumPath(condominiumId)}/reservations`,
    { method: "POST", body: JSON.stringify(input) }
  )
}

export function updateReservation(
  condominiumId: string,
  reservationId: string,
  input: { status: "approved" | "rejected" | "cancelled"; reviewNote?: string }
) {
  return apiRequest<Reservation>(
    `${condominiumPath(condominiumId)}/reservations/${encodeURIComponent(reservationId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}

export function createReservableSpace(
  condominiumId: string,
  input: { name: string; description: string | null; policy: SpacePolicyInput }
) {
  return apiRequest<{ space: ReservableSpace }>(
    `${condominiumPath(condominiumId)}/reservable-spaces`,
    { method: "POST", body: JSON.stringify(input) }
  )
}

export function replaceReservableSchedule(
  condominiumId: string,
  spaceId: string,
  days: Array<{
    dayOfWeek: number
    mode: "closed" | "available"
    opensAt?: string | null
    closesAt?: string | null
    blocks?: Array<{ opensAt: string; closesAt: string }>
  }>
) {
  return apiRequest<unknown>(
    `${condominiumPath(condominiumId)}/reservable-spaces/${encodeURIComponent(spaceId)}/schedule`,
    { method: "PUT", body: JSON.stringify({ days }) }
  )
}

export function updateReservableSpace(
  condominiumId: string,
  spaceId: string,
  input: { isActive: boolean }
) {
  return apiRequest<{ space: ReservableSpace }>(
    `${condominiumPath(condominiumId)}/reservable-spaces/${encodeURIComponent(spaceId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}
