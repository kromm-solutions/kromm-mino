import { z } from "zod"

const scheduleFields = {
  publishedAt: z.iso
    .datetime()
    .transform((value) => new Date(value))
    .nullable()
    .optional(),
  expiresAt: z.iso
    .datetime()
    .transform((value) => new Date(value))
    .nullable()
    .optional(),
}

function hasValidSchedule(value: {
  publishedAt?: Date | null
  expiresAt?: Date | null
}) {
  return (
    value.publishedAt == null ||
    value.expiresAt == null ||
    value.expiresAt > value.publishedAt
  )
}

export const createAnnouncementSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    body: z.string().trim().min(1).max(10000),
    status: z.enum(["draft", "published"]).default("draft"),
    ...scheduleFields,
  })
  .refine(hasValidSchedule, {
    message: "Expiration must be later than publication.",
    path: ["expiresAt"],
  })
  .refine(
    (value) => value.status === "published" || value.publishedAt == null,
    {
      message: "Draft announcements cannot have a publication date.",
      path: ["publishedAt"],
    }
  )

export const updateAnnouncementSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    body: z.string().trim().min(1).max(10000).optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
    ...scheduleFields,
  })
  .refine(
    (value) => Object.values(value).some((entry) => entry !== undefined),
    {
      message: "At least one field must be updated.",
    }
  )
  .refine(hasValidSchedule, {
    message: "Expiration must be later than publication.",
    path: ["expiresAt"],
  })
  .refine((value) => value.status !== "draft" || value.publishedAt == null, {
    message: "Draft announcements cannot have a publication date.",
    path: ["publishedAt"],
  })

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>
