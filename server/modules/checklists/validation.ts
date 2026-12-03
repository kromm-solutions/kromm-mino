import { z } from "zod"

export const checklistTaskSchema = z.strictObject({
  title: z.string().trim().min(1).max(160),
  instructions: z.string().trim().max(2_000).nullable().optional(),
})

export const checklistDraftSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4_000).nullable().optional(),
  tasks: z.array(checklistTaskSchema).max(100),
})

export const createChecklistSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4_000).nullable().optional(),
  tasks: z.array(checklistTaskSchema).max(100).optional(),
})

export const markChecklistTaskSchema = z.discriminatedUnion("result", [
  z.strictObject({ result: z.literal("complete") }),
  z.strictObject({
    result: z.literal("incident"),
    incidentReason: z.string().trim().min(1).max(2_000),
  }),
])

export type ChecklistTaskInput = z.infer<typeof checklistTaskSchema>
export type CreateChecklistInput = z.infer<typeof createChecklistSchema>
export type ChecklistDraftInput = z.infer<typeof checklistDraftSchema>
export type MarkChecklistTaskInput = z.infer<typeof markChecklistTaskSchema>
