import { z } from "zod"

export const createUnitSchema = z.object({
  building: z.string().trim().min(1).max(80).optional(),
  number: z.string().trim().min(1).max(40),
  floor: z.number().int().min(-5).max(200).nullable().optional(),
})

export const assignUnitMemberSchema = z.object({
  email: z.email().trim().toLowerCase(),
  role: z.enum(["owner", "resident", "tenant"]),
})

export type CreateUnitInput = z.infer<typeof createUnitSchema>
export type AssignUnitMemberInput = z.infer<typeof assignUnitMemberSchema>
