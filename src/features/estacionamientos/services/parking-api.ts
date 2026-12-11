export type ParkingBuilding = {
  id: string
  name: string
}

export type ParkingDirectorySpace = {
  id: string
  buildingId: string
  building: string
  code: string
  status: "operational" | "out_of_service"
  filialId: string | null
  filialBuilding: string | null
  filialNumber: string | null
}

export type ParkingUnit = {
  id: string
  building: string
  number: string
  code: string
  status: "active" | "inactive"
}

export type ParkingAssignment = {
  id: string
  filialId: string
  filialBuilding: string
  filialNumber: string
  startsAt: string
  endsAt: string | null
  assignedByUserId: string
  endedByUserId: string | null
  createdAt: string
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

function path(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export function listParkingBuildings(condominiumId: string) {
  return request<ParkingBuilding[]>(`${path(condominiumId)}/parking-buildings`)
}

export function listParkingDirectory(condominiumId: string) {
  return request<ParkingDirectorySpace[]>(
    `${path(condominiumId)}/parking-spaces`
  )
}

export function listParkingUnits(condominiumId: string) {
  return request<ParkingUnit[]>(`${path(condominiumId)}/units`)
}

export function createParkingBuilding(condominiumId: string, name: string) {
  return request<ParkingBuilding>(`${path(condominiumId)}/parking-buildings`, {
    method: "POST",
    body: JSON.stringify({ name }),
  })
}

export function createParkingSpace(
  condominiumId: string,
  buildingId: string,
  code: string
) {
  return request(
    `${path(condominiumId)}/parking-buildings/${encodeURIComponent(buildingId)}/spaces`,
    {
      method: "POST",
      body: JSON.stringify({ code }),
    }
  )
}

export function updateParkingSpaceStatus(
  condominiumId: string,
  spaceId: string,
  status: ParkingDirectorySpace["status"]
) {
  return request<ParkingDirectorySpace>(
    `${path(condominiumId)}/parking-spaces/${encodeURIComponent(spaceId)}`,
    { method: "PATCH", body: JSON.stringify({ status }) }
  )
}

export function listParkingAssignments(condominiumId: string, spaceId: string) {
  return request<ParkingAssignment[]>(
    `${path(condominiumId)}/parking-spaces/${encodeURIComponent(spaceId)}/assignments`
  )
}

export function createParkingAssignment(
  condominiumId: string,
  spaceId: string,
  input: { filialId: string; startsAt: string; endsAt: string | null }
) {
  return request<ParkingAssignment>(
    `${path(condominiumId)}/parking-spaces/${encodeURIComponent(spaceId)}/assignments`,
    { method: "POST", body: JSON.stringify(input) }
  )
}
