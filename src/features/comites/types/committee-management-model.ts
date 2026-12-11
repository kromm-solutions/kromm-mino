import type { CommitteeMember } from "../services/comites-api"

export function isCurrentCommitteeMember(member: CommitteeMember) {
  const now = Date.now()

  return (
    !member.revokedAt &&
    !member.unitRevokedAt &&
    new Date(member.validFrom).getTime() <= now &&
    (!member.validUntil || new Date(member.validUntil).getTime() > now) &&
    new Date(member.unitValidFrom).getTime() <= now &&
    (!member.unitValidUntil || new Date(member.unitValidUntil).getTime() > now)
  )
}
