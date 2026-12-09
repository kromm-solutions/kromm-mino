import { z } from "zod"

export const createUnitSchema = z.object({
  building: z.string().trim().min(1).max(80).optional(),
  number: z.string().trim().min(1).max(40),
  code: z.string().trim().min(1).max(120).optional(),
  area: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/)
    .optional(),
  coefficient: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,2})(?:\.\d{1,10})?$/)
    .refine((value) => Number(value) <= 100, "Coefficient cannot exceed 100.")
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
  floor: z.number().int().min(-5).max(200).nullable().optional(),
})

export const updateUnitSchema = createUnitSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one unit field is required."
  )

export const assignUnitMemberSchema = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email()),
    role: z.enum(["owner", "resident", "tenant"]),
    validFrom: z.iso.datetime({ offset: true }).optional(),
    validUntil: z.iso.datetime({ offset: true }).nullable().optional(),
  })
  .refine(
    (value) =>
      !value.validUntil ||
      new Date(value.validUntil).getTime() >
        new Date(value.validFrom ?? Date.now()).getTime(),
    {
      message: "validUntil must be later than validFrom.",
      path: ["validUntil"],
    }
  )

export const revokeUnitMemberSchema = z.object({
  membershipId: z.uuid(),
})

export type CreateUnitInput = z.infer<typeof createUnitSchema>
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>
export type AssignUnitMemberInput = z.infer<typeof assignUnitMemberSchema>
