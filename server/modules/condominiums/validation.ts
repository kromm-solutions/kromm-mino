import { z } from "zod"

export const createCondominiumSchema = z.object({
  name: z.string().trim().min(2).max(120),
})

export const updateCondominiumSchema = z.object({
  name: z.string().trim().min(2).max(120),
})

export const addCondominiumMemberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(["owner", "manager", "finance", "security", "resident"]),
})

export const updateCondominiumMemberRoleSchema = z.object({
  role: z.enum(["owner", "manager", "finance", "security", "resident"]),
})

export type CreateCondominiumInput = z.infer<typeof createCondominiumSchema>
export type UpdateCondominiumInput = z.infer<typeof updateCondominiumSchema>
export type AddCondominiumMemberInput = z.infer<
  typeof addCondominiumMemberSchema
>
export type UpdateCondominiumMemberRoleInput = z.infer<
  typeof updateCondominiumMemberRoleSchema
>
