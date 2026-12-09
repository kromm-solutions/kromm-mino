import { z } from "zod"

export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(5000),
  categoryId: z.uuid(),
  unitId: z.uuid().nullable().optional(),
})

export const createRequestCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  group: z.enum(["administration", "finance", "security", "all"]),
  isInternal: z.boolean().default(false),
})

export const updateRequestCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    group: z.enum(["administration", "finance", "security", "all"]).optional(),
    isInternal: z.boolean().optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "Provide at least one category change.",
  })

export const updateRequestSchema = z
  .object({
    status: z.enum(["new", "in_progress", "resolved", "closed"]).optional(),
    assigneeEmail: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email())
      .nullable()
      .optional(),
    note: z.string().trim().min(2).max(1000).optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "Provide at least one request change.",
  })

export const createRequestCommentSchema = z.object({
  message: z.string().trim().min(1).max(2000),
})

export type CreateRequestInput = z.infer<typeof createRequestSchema>
export type CreateRequestCategoryInput = z.infer<
  typeof createRequestCategorySchema
>
export type UpdateRequestCategoryInput = z.infer<
  typeof updateRequestCategorySchema
>
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>
export type CreateRequestCommentInput = z.infer<
  typeof createRequestCommentSchema
>
