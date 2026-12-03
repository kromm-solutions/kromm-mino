import { z } from "zod"

export const createParkingBuildingSchema = z.object({
  name: z.string().trim().min(2).max(100),
})

export const createParkingSpaceSchema = z.object({
  code: z.string().trim().min(1).max(40),
})

export const updateParkingSpaceStatusSchema = z.object({
  status: z.enum(["operational", "out_of_service"]),
})

export const createParkingAssignmentSchema = z
  .object({
    filialId: z.uuid(),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }).nullable().optional(),
  })
  .refine(
    ({ startsAt, endsAt }) =>
      endsAt == null ||
      new Date(endsAt).getTime() > new Date(startsAt).getTime(),
    { message: "endsAt must be later than startsAt", path: ["endsAt"] }
  )

export type CreateParkingBuildingInput = z.infer<
  typeof createParkingBuildingSchema
>
export type CreateParkingSpaceInput = z.infer<typeof createParkingSpaceSchema>
export type UpdateParkingSpaceStatusInput = z.infer<
  typeof updateParkingSpaceStatusSchema
>
export type CreateParkingAssignmentInput = z.infer<
  typeof createParkingAssignmentSchema
>
