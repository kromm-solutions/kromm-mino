import { z } from "zod"
import { membershipRole } from "@server/db/schema/condominiums"

export const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(membershipRole.enumValues),
})

export const invitationTokenSchema = z.object({
  token: z.string().min(40).max(128),
})

export const invitationIdSchema = z.uuid()

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>
