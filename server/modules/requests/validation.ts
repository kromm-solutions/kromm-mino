import { z } from "zod"

export const requestCategories = [
  "maintenance",
  "security",
  "cleaning",
  "common_area",
  "other",
] as const

export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(5000),
  category: z.enum(requestCategories),
  unitId: z.uuid().nullable().optional(),
})

export const updateRequestSchema = z.object({
  status: z.enum(["new", "in_progress", "resolved", "closed"]),
})

export type CreateRequestInput = z.infer<typeof createRequestSchema>
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>
