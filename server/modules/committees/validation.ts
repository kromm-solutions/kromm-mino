import { z } from "zod"

const committeeMemberSchema = z
  .object({
    unitMembershipId: z.uuid(),
    validFrom: z.iso.datetime({ offset: true }).optional(),
    validUntil: z.iso.datetime({ offset: true }).optional(),
  })
  .refine(
    ({ validFrom, validUntil }) =>
      validUntil === undefined ||
      new Date(validUntil).getTime() >
        new Date(validFrom ?? Date.now()).getTime(),
    { message: "validUntil must be later than validFrom", path: ["validUntil"] }
  )

export const createCommitteeSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    administrativeReports: z.boolean(),
    financialReports: z.boolean(),
    members: z.array(committeeMemberSchema).min(1).max(100),
  })
  .refine((input) => input.administrativeReports || input.financialReports, {
    message: "At least one report permission is required.",
  })
  .refine(
    (input) =>
      new Set(input.members.map((member) => member.unitMembershipId)).size ===
      input.members.length,
    { message: "The same unit owner cannot be listed twice." }
  )

export const updateCommitteeSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    administrativeReports: z.boolean().optional(),
    financialReports: z.boolean().optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { message: "Provide at least one committee update." }
  )

export const addCommitteeMemberSchema = committeeMemberSchema

export const revokeCommitteeMemberSchema = z.object({
  membershipId: z.uuid(),
})

export type CreateCommitteeInput = z.infer<typeof createCommitteeSchema>
export type UpdateCommitteeInput = z.infer<typeof updateCommitteeSchema>
export type AddCommitteeMemberInput = z.infer<typeof addCommitteeMemberSchema>
export type RevokeCommitteeMemberInput = z.infer<
  typeof revokeCommitteeMemberSchema
>
