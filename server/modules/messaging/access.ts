import { getCondominiumMembership } from "@server/modules/condominiums/access"

export async function getMessagingAccess(
  condominiumId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role !== "owner" && membership.role !== "manager") {
    return { kind: "forbidden" as const }
  }
  return { kind: "ok" as const, membership }
}
