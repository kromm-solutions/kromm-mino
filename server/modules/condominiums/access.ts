import { and, eq, isNull } from "drizzle-orm"
import { getDatabase } from "@server/db"
import { condominiumMemberships } from "@server/db/schema"
import { membershipRole } from "@server/db/schema/condominiums"
import { caseGroup } from "@server/db/schema/requests"

export type CondominiumRole = (typeof membershipRole.enumValues)[number]
export type CaseGroup = (typeof caseGroup.enumValues)[number]

export function canManageCondominium(role: CondominiumRole) {
  return role === "owner" || role === "manager"
}

export function canAccessFinancialData(role: CondominiumRole) {
  return role === "owner" || role === "manager" || role === "finance"
}

export function canAccessSecurityData(role: CondominiumRole) {
  return role === "owner" || role === "manager" || role === "security"
}

export function canAccessCaseGroup(
  role: CondominiumRole,
  group: CaseGroup,
  isInternal: boolean
) {
  if (canManageCondominium(role)) return true
  if (role === "resident") return !isInternal
  if (role === "finance") return group === "finance" || group === "all"
  if (role === "security") return group === "security" || group === "all"
  return false
}

export function eligibleCaseAssigneeRoles(group: CaseGroup): CondominiumRole[] {
  if (group === "finance") return ["owner", "manager", "finance"]
  if (group === "security") return ["owner", "manager", "security"]
  if (group === "all") {
    return ["owner", "manager", "finance", "security"]
  }
  return ["owner", "manager"]
}

export async function getCondominiumMembership(
  condominiumId: string,
  userId: string
) {
  const [membership] = await getDatabase()
    .select({
      id: condominiumMemberships.id,
      role: condominiumMemberships.role,
    })
    .from(condominiumMemberships)
    .where(
      and(
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(condominiumMemberships.userId, userId),
        isNull(condominiumMemberships.revokedAt)
      )
    )
    .limit(1)

  return membership ?? null
}
