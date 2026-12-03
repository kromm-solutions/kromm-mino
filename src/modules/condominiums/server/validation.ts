import { z } from "zod"

export const createCondominiumSchema = z.object({
  name: z.string().trim().min(2).max(120),
})

export const addCondominiumMemberSchema = z.object({
  email: z.email().trim().toLowerCase(),
  role: z.enum(["manager", "resident"]),
})

export type CreateCondominiumInput = z.infer<typeof createCondominiumSchema>
export type AddCondominiumMemberInput = z.infer<
  typeof addCondominiumMemberSchema
>
