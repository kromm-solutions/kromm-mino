export type PlatformPlan = {
  id: string
  code: string
  name: string
  description: string
  maxSeats: number | null
  isDefault: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type PlatformCondominium = {
  id: string
  name: string
  createdAt: string
  planId: string | null
  planCode: string | null
  planName: string
  seatLimitOverride: number | null
  seatLimit: number | null
  activeMembers: number
  activeInvitations: number
  usedSeats: number
  availableSeats: number | null
  owners: Array<{ name: string; email: string }>
}

export type PlatformUser = {
  id: string
  name: string
  email: string
  isPlatformAdmin: boolean
  createdAt: string
  activeMemberships: number
}

export type PlatformOverview = {
  plans: PlatformPlan[]
  condominiums: PlatformCondominium[]
  users: PlatformUser[]
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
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

export function getPlatformAccess() {
  return request<{ isPlatformAdmin: boolean }>("/api/platform/me")
}

export function getPlatformOverview() {
  return request<PlatformOverview>("/api/platform/overview")
}

export function createPlatformPlan(input: {
  code: string
  name: string
  description: string
  maxSeats: number | null
  isDefault: boolean
  isActive: boolean
}) {
  return request<PlatformPlan>("/api/platform/plans", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updatePlatformPlan(
  planId: string,
  input: {
    name?: string
    description?: string
    maxSeats?: number | null
    isDefault?: boolean
    isActive?: boolean
  }
) {
  return request<PlatformPlan>(
    `/api/platform/plans/${encodeURIComponent(planId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  )
}

export function updateCondominiumPlan(
  condominiumId: string,
  input: {
    planId: string | null
    seatLimitOverride: number | null
  }
) {
  return request<unknown>(
    `/api/platform/condominiums/${encodeURIComponent(condominiumId)}/plan`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  )
}

export function updateUserPlatformAdmin(
  userId: string,
  isPlatformAdmin: boolean
) {
  return request<{ id: string; isPlatformAdmin: boolean }>(
    `/api/platform/users/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ isPlatformAdmin }),
    }
  )
}
