export type RequestStatus = "new" | "in_progress" | "resolved" | "closed"

export type ServiceRequest = {
  id: string
  condominiumId: string
  unitId: string | null
  createdByUserId: string
  assigneeMembershipId: string | null
  title: string
  description: string
  categoryId: string
  status: RequestStatus
  createdAt: string
  updatedAt: string
}

export type RequestCategory = {
  id: string
  name: string
  group: "administration" | "finance" | "security" | "all"
  isInternal: boolean
  status: "active" | "archived"
}

export type RequestUnit = {
  id: string
  building: string
  number: string
  code: string
  status: "active" | "inactive"
}

export type RequestActivity = {
  id: string
  type: "created" | "status_changed" | "assignee_changed" | "commented"
  fromStatus: RequestStatus | null
  toStatus: RequestStatus | null
  fromAssigneeMembershipId: string | null
  toAssigneeMembershipId: string | null
  note: string | null
  createdAt: string
  actorUserId: string
  actorName: string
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

function base(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export function listRequests(condominiumId: string) {
  return request<ServiceRequest[]>(`${base(condominiumId)}/requests`)
}

export function listRequestCategories(condominiumId: string) {
  return request<RequestCategory[]>(`${base(condominiumId)}/request-categories`)
}

export function createRequestCategory(
  condominiumId: string,
  input: {
    name: string
    group: RequestCategory["group"]
    isInternal: boolean
  }
) {
  return request<RequestCategory>(`${base(condominiumId)}/request-categories`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateRequestCategory(
  condominiumId: string,
  categoryId: string,
  input: Partial<
    Pick<RequestCategory, "name" | "group" | "isInternal" | "status">
  >
) {
  return request<RequestCategory>(
    `${base(condominiumId)}/request-categories/${encodeURIComponent(categoryId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}

export function listRequestUnits(condominiumId: string) {
  return request<RequestUnit[]>(`${base(condominiumId)}/units`)
}

export function createRequest(
  condominiumId: string,
  input: {
    title: string
    description: string
    categoryId: string
    unitId?: string | null
  }
) {
  return request<ServiceRequest>(`${base(condominiumId)}/requests`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateRequest(
  condominiumId: string,
  requestId: string,
  input: {
    status?: RequestStatus
    assigneeEmail?: string | null
    note?: string
  }
) {
  return request<ServiceRequest>(
    `${base(condominiumId)}/requests/${encodeURIComponent(requestId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}

export function listRequestActivity(condominiumId: string, requestId: string) {
  return request<RequestActivity[]>(
    `${base(condominiumId)}/requests/${encodeURIComponent(requestId)}/activity`
  )
}

export function addRequestComment(
  condominiumId: string,
  requestId: string,
  message: string
) {
  return request<unknown>(
    `${base(condominiumId)}/requests/${encodeURIComponent(requestId)}/comments`,
    { method: "POST", body: JSON.stringify({ message }) }
  )
}

