export type CommitteeStatus = "active" | "archived"

export type Committee = {
  id: string
  condominiumId: string
  name: string
  administrativeReports: boolean
  financialReports: boolean
  status: CommitteeStatus
  createdByUserId: string
  createdAt: string
  updatedAt: string
  archivedAt: string | null
}

export type CommitteeOwner = {
  id: string
  name: string
  email: string
  building: string
  number: string
}

export type CommitteeMember = {
  id: string
  unitMembershipId: string
  userId: string
  name: string
  email: string
  unitBuilding: string
  unitNumber: string
  validFrom: string
  validUntil: string | null
  unitValidFrom: string
  unitValidUntil: string | null
  unitRevokedAt: string | null
  grantedByUserId: string
  revokedAt: string | null
  revokedByUserId: string | null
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

function base(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

function committeePath(condominiumId: string, committeeId: string) {
  return `${base(condominiumId)}/committees/${encodeURIComponent(committeeId)}`
}

export function listCommittees(condominiumId: string) {
  return request<Committee[]>(`${base(condominiumId)}/committees`)
}

export function createCommittee(
  condominiumId: string,
  input: {
    name: string
    administrativeReports: boolean
    financialReports: boolean
    members: Array<{ unitMembershipId: string }>
  }
) {
  return request<Committee>(`${base(condominiumId)}/committees`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateCommittee(
  condominiumId: string,
  committeeId: string,
  input: {
    name?: string
    administrativeReports?: boolean
    financialReports?: boolean
    status?: CommitteeStatus
  }
) {
  return request<Committee>(committeePath(condominiumId, committeeId), {
    method: "PATCH",
    body: JSON.stringify(input),
  })
}

export function listCommitteeMembers(
  condominiumId: string,
  committeeId: string
) {
  return request<CommitteeMember[]>(
    `${committeePath(condominiumId, committeeId)}/members`
  )
}

export function addCommitteeMember(
  condominiumId: string,
  committeeId: string,
  unitMembershipId: string,
  validUntil?: string
) {
  return request<CommitteeMember>(
    `${committeePath(condominiumId, committeeId)}/members`,
    {
      method: "POST",
      body: JSON.stringify({
        unitMembershipId,
        ...(validUntil ? { validUntil } : {}),
      }),
    }
  )
}

export function revokeCommitteeMember(
  condominiumId: string,
  committeeId: string,
  membershipId: string
) {
  return request<CommitteeMember>(
    `${committeePath(condominiumId, committeeId)}/members`,
    { method: "DELETE", body: JSON.stringify({ membershipId }) }
  )
}

export async function listCommitteeOwners(condominiumId: string) {
  const units = await request<
    Array<{ id: string; building: string; number: string; status: string }>
  >(`${base(condominiumId)}/units`)
  const owners = await Promise.all(
    units
      .filter((unit) => unit.status === "active")
      .map(async (unit) => {
        const members = await request<
          Array<{
            id: string
            name: string
            email: string
            role: "owner" | "resident" | "tenant"
          }>
        >(`${base(condominiumId)}/units/${encodeURIComponent(unit.id)}/members`)
        return members
          .filter((member) => member.role === "owner")
          .map((member) => ({
            id: member.id,
            name: member.name,
            email: member.email,
            building: unit.building,
            number: unit.number,
          }))
      })
  )
  return owners.flat()
}
