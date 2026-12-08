import { z } from "zod"

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const spacePolicyFields = z.object({
  timezone: z.string().min(1).max(80).refine(isTimezone, "Unknown time zone."),
  blockMode: z.enum(["hourly", "predefined"]),
  minDurationMinutes: z.number().int().min(1),
  maxDurationMinutes: z.number().int().min(1),
  maxPeople: z.number().int().min(1),
  physicalCapacity: z.number().int().min(1),
  maxConcurrentPeople: z.number().int().min(1),
  maxReservationsPerBranchPerDay: z.number().int().min(0),
  maxReservationsPerBranchPerWeek: z.number().int().min(0),
  maxReservationsPerYear: z.number().int().min(0),
  minMinutesBetweenStarts: z.number().int().min(0),
  maxReservationsPerSlot: z.number().int().min(0),
  requiresApproval: z.boolean(),
  allowHolidayBookings: z.boolean(),
  terms: z.string().trim().min(1).max(10000),
})

const spacePolicySchema = spacePolicyFields.superRefine((policy, context) => {
  if (policy.minDurationMinutes > policy.maxDurationMinutes) {
    context.addIssue({
      code: "custom",
      path: ["maxDurationMinutes"],
      message: "Maximum duration must be at least the minimum duration.",
    })
  }
})

export const createSpaceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  policy: spacePolicySchema,
})

export const updateSpaceSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    isActive: z.boolean().optional(),
    policy: spacePolicyFields.partial().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  })

export const dayScheduleSchema = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    mode: z.enum(["closed", "free_use", "available"]),
    opensAt: timeSchema.nullable().optional(),
    closesAt: timeSchema.nullable().optional(),
    blocks: z
      .array(
        z.object({
          opensAt: timeSchema,
          closesAt: timeSchema,
        })
      )
      .optional(),
  })
  .superRefine((day, context) => {
    const blocks = day.blocks ?? []
    if (day.mode === "closed") {
      if (day.opensAt || day.closesAt || blocks.length > 0) {
        context.addIssue({
          code: "custom",
          path: ["mode"],
          message: "Closed days cannot define hours or blocks.",
        })
      }
      return
    }

    if (!day.opensAt || !day.closesAt || day.opensAt >= day.closesAt) {
      context.addIssue({
        code: "custom",
        path: ["closesAt"],
        message: "Open days need a same-day opening and closing time.",
      })
      return
    }

    if (day.mode === "free_use" && blocks.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["blocks"],
        message: "Free-use days do not accept reservation blocks.",
      })
    }

    const sortedBlocks = [...blocks].sort((a, b) =>
      a.opensAt.localeCompare(b.opensAt)
    )
    for (let index = 0; index < sortedBlocks.length; index += 1) {
      const block = sortedBlocks[index]
      if (
        block.opensAt >= block.closesAt ||
        block.opensAt < (day.opensAt ?? "") ||
        block.closesAt > (day.closesAt ?? "")
      ) {
        context.addIssue({
          code: "custom",
          path: ["blocks", index],
          message: "Blocks must fit within the day's opening hours.",
        })
      }
      const previous = sortedBlocks.at(index - 1)
      if (previous && previous.closesAt > block.opensAt) {
        context.addIssue({
          code: "custom",
          path: ["blocks", index],
          message: "Reservation blocks cannot overlap.",
        })
      }
    }
  })

export const replaceScheduleSchema = z
  .object({ days: z.array(dayScheduleSchema).length(7) })
  .superRefine(({ days }, context) => {
    if (new Set(days.map((day) => day.dayOfWeek)).size !== 7) {
      context.addIssue({
        code: "custom",
        path: ["days"],
        message:
          "Provide exactly one schedule for each weekday (Monday to Sunday).",
      })
    }
  })

export const createHolidaySchema = z.object({
  day: z.iso.date(),
  name: z.string().trim().min(2).max(120),
})

export const availabilityQuerySchema = z
  .object({
    from: z.iso.datetime({ offset: true }),
    to: z.iso.datetime({ offset: true }),
  })
  .superRefine((value, context) => {
    if (new Date(value.to) <= new Date(value.from)) {
      context.addIssue({
        code: "custom",
        path: ["to"],
        message: "The end of the availability range must follow its start.",
      })
    }
  })

export const createReservationSchema = z
  .object({
    spaceId: z.uuid(),
    unitId: z.uuid(),
    startAt: z.iso.datetime({ offset: true }),
    endAt: z.iso.datetime({ offset: true }),
    attendeeCount: z.number().int().min(1),
    acceptedPolicyVersion: z.number().int().min(1),
    acceptTerms: z.literal(true),
    note: z.string().trim().max(500).nullable().optional(),
  })
  .superRefine((value, context) => {
    const startAt = new Date(value.startAt)
    const endAt = new Date(value.endAt)
    if (endAt <= startAt) {
      context.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "The reservation end must be after its start.",
      })
    }
  })

export const updateReservationSchema = z
  .object({
    status: z.enum(["approved", "rejected", "cancelled"]),
    reviewNote: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((value, context) => {
    if (value.status === "rejected" && !value.reviewNote?.trim()) {
      context.addIssue({
        code: "custom",
        path: ["reviewNote"],
        message: "A rejection reason is required.",
      })
    }
  })

export type SpacePolicyInput = z.infer<typeof spacePolicySchema>
export type CreateSpaceInput = z.infer<typeof createSpaceSchema>
export type UpdateSpaceInput = z.infer<typeof updateSpaceSchema>
export type ReplaceScheduleInput = z.infer<typeof replaceScheduleSchema>
export type CreateHolidayInput = z.infer<typeof createHolidaySchema>
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>
export type CreateReservationInput = z.infer<typeof createReservationSchema>
export type UpdateReservationInput = z.infer<typeof updateReservationSchema>

function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value })
    return true
  } catch {
    return false
  }
}
