import type { Member } from "./members.types"

export async function fetchCondominiumMembers(
  condominiumId: string
): Promise<Member[]> {
  const response = await fetch(
    `/api/condominiums/${encodeURIComponent(condominiumId)}/members`
  )
  if (!response.ok) return []
  const payload = (await response.json()) as { data?: Member[] }
  return payload.data ?? []
}
