import { z } from "zod"

export const createPlanSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-_]{1,39}$/, {
      message:
        "El código debe tener entre 2 y 40 caracteres (letras minúsculas, números, - o _).",
    }),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(""),
  maxSeats: z.number().int().min(1).max(100000).nullable(),
  maxStorageBytes: z
    .number()
    .int()
    .min(1024 * 1024)
    .max(1024 * 1024 * 1024 * 1024)
    .nullable()
    .optional(),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
})

export const updatePlanSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(400).optional(),
    maxSeats: z.number().int().min(1).max(100000).nullable().optional(),
    maxStorageBytes: z
      .number()
      .int()
      .min(1024 * 1024)
      .max(1024 * 1024 * 1024 * 1024)
      .nullable()
      .optional(),
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (value) =>
      Object.values(value as Record<string, unknown>).some(
        (entry) => entry !== undefined
      ),
    { message: "Provide at least one field to update." }
  )

export const updateCondominiumPlanSchema = z.object({
  planId: z.uuid().nullable(),
  seatLimitOverride: z.number().int().min(1).max(100000).nullable(),
  storageLimitOverrideBytes: z
    .number()
    .int()
    .min(1024 * 1024)
    .max(1024 * 1024 * 1024 * 1024)
    .nullable()
    .optional(),
})

export const updateUserPlatformAdminSchema = z.object({
  isPlatformAdmin: z.boolean(),
})

export type CreatePlanInput = z.infer<typeof createPlanSchema>
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>
export type UpdateCondominiumPlanInput = z.infer<
  typeof updateCondominiumPlanSchema
>
export type UpdateUserPlatformAdminInput = z.infer<
  typeof updateUserPlatformAdminSchema
>
