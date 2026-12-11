export type CondominiumMember = {
  id: string
  userId: string
  name: string
  email: string
  role: "owner" | "manager" | "finance" | "security" | "resident"
  joinedAt: string
}

export type CondominiumSeatSummary = {
  planId: string | null
  planCode: string | null
  planName: string
  seatLimitOverride: number | null
  seatLimit: number | null
  activeMembers: number
  activeInvitations: number
  usedSeats: number
  availableSeats: number | null
  isAtLimit: boolean
}

export type CondominiumInvitation = {
  id: string
  email: string
  role: CondominiumMember["role"]
  status:
    | "pending"
    | "provider_unconfigured"
    | "delivery_failed"
    | "delivery_uncertain"
  expiresAt: string
  lastSentAt: string | null
  deliveryErrorCode: string | null
  createdAt: string
}

export class MembersApiError extends Error {
  constructor(
    message: string,
    readonly code?: string
  ) {
    super(message)
    this.name = "MembersApiError"
  }
}

export type MemberUnitAssignment = {
  id: string
  unitId: string
  building: string
  number: string
  code: string
  role: "owner" | "resident" | "tenant"
  validFrom: string
  validUntil: string | null
  revokedAt: string | null
  createdAt: string
}

export type MemberUnit = {
  id: string
  building: string
  number: string
  code: string
  status: "active" | "inactive"
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  })
  if (response.status === 204) return undefined as T
  const payload = (await response.json()) as {
    data?: T
    error?: string
    code?: string
  }
  if (!response.ok || payload.data === undefined) {
    throw new MembersApiError(
      payload.error ?? "No se pudo completar la operación.",
      payload.code
    )
  }
  return payload.data
}

function condominiumPath(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export async function listMembersWithSeats(condominiumId: string): Promise<{
  members: CondominiumMember[]
  seats: CondominiumSeatSummary | null
}> {
  const response = await fetch(`${condominiumPath(condominiumId)}/members`)
  const payload = (await response.json()) as {
    data?: CondominiumMember[]
    seats?: CondominiumSeatSummary | null
    error?: string
    code?: string
  }
  if (!response.ok || payload.data === undefined) {
    throw new MembersApiError(
      payload.error ?? "No se pudo completar la operación.",
      payload.code
    )
  }
  return {
    members: payload.data,
    seats: payload.seats ?? null,
  }
}

export type CondominiumPlanOption = {
  id: string
  code: string
  name: string
  description: string
  maxSeats: number | null
  isDefault: boolean
}

export function getCondominiumSeats(condominiumId: string) {
  return request<{
    seats: CondominiumSeatSummary
    plans: CondominiumPlanOption[]
  }>(`${condominiumPath(condominiumId)}/seats`)
}

export function listMembers(condominiumId: string) {
  return request<CondominiumMember[]>(
    `${condominiumPath(condominiumId)}/members`
  )
}

export function listInvitations(condominiumId: string) {
  return request<CondominiumInvitation[]>(
    `${condominiumPath(condominiumId)}/invitations`
  )
}

export function addMember(
  condominiumId: string,
  input: { email: string; role: CondominiumMember["role"] }
) {
  return request<CondominiumMember>(
    `${condominiumPath(condominiumId)}/members`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )
}

export function createInvitation(
  condominiumId: string,
  input: { email: string; role: CondominiumMember["role"] }
) {
  return request<CondominiumInvitation>(
    `${condominiumPath(condominiumId)}/invitations`,
    { method: "POST", body: JSON.stringify(input) }
  )
}

export function resendInvitation(condominiumId: string, invitationId: string) {
  return request<CondominiumInvitation>(
    `${condominiumPath(condominiumId)}/invitations/${encodeURIComponent(invitationId)}/resend`,
    { method: "POST" }
  )
}

export function revokeInvitation(condominiumId: string, invitationId: string) {
  return request<void>(
    `${condominiumPath(condominiumId)}/invitations/${encodeURIComponent(invitationId)}`,
    { method: "DELETE" }
  )
}

export function revokeMember(condominiumId: string, membershipId: string) {
  return request<void>(
    `${condominiumPath(condominiumId)}/members/${encodeURIComponent(membershipId)}`,
    { method: "DELETE" }
  )
}

export function updateMemberRole(
  condominiumId: string,
  membershipId: string,
  role: CondominiumMember["role"]
) {
  return request<{ id: string; role: CondominiumMember["role"] }>(
    `${condominiumPath(condominiumId)}/members/${encodeURIComponent(membershipId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }
  )
}

export function listMemberUnits(condominiumId: string, membershipId: string) {
  return request<MemberUnitAssignment[]>(
    `${condominiumPath(condominiumId)}/members/${encodeURIComponent(membershipId)}/units`
  )
}

export function listUnits(condominiumId: string) {
  return request<MemberUnit[]>(`${condominiumPath(condominiumId)}/units`)
}

export function assignMemberToUnit(
  condominiumId: string,
  unitId: string,
  input: {
    email: string
    role: MemberUnitAssignment["role"]
    validFrom?: string
    validUntil?: string | null
  }
) {
  return request<unknown>(
    `${condominiumPath(condominiumId)}/units/${encodeURIComponent(unitId)}/members`,
    { method: "POST", body: JSON.stringify(input) }
  )
}

export function revokeMemberFromUnit(
  condominiumId: string,
  unitId: string,
  assignmentId: string
) {
  return request<void>(
    `${condominiumPath(condominiumId)}/units/${encodeURIComponent(unitId)}/members/${encodeURIComponent(assignmentId)}`,
    { method: "DELETE" }
  )
}
