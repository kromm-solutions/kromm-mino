import { describe, expect, it } from "vitest"
import {
  createParkingAssignmentSchema,
  createParkingBuildingSchema,
  createParkingSpaceSchema,
  updateParkingSpaceStatusSchema,
} from "../validation"

describe("parking validation schemas", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111"

  it("accepts permanent and time-bounded parking assignments when endsAt is after startsAt", () => {
    expect(
      createParkingAssignmentSchema.safeParse({
        filialId: validUuid,
        startsAt: "2026-12-06T08:00:00Z",
        endsAt: null,
      }).success
    ).toBe(true)

    expect(
      createParkingAssignmentSchema.safeParse({
        filialId: validUuid,
        startsAt: "2026-12-06T08:00:00Z",
        endsAt: "2026-12-06T12:00:00Z",
      }).success
    ).toBe(true)
  })

  it("rejects assignments where endsAt is before or equal to startsAt", () => {
    const parsed = createParkingAssignmentSchema.safeParse({
      filialId: validUuid,
      startsAt: "2026-12-06T10:00:00Z",
      endsAt: "2026-12-06T09:00:00Z",
    })
    expect(parsed.success).toBe(false)
  })

  it("validates building names, space codes, and status values", () => {
    expect(
      createParkingBuildingSchema.safeParse({ name: "  Torre Norte  " }).success
    ).toBe(true)
    expect(
      createParkingSpaceSchema.safeParse({ code: "  P-101 " }).success
    ).toBe(true)
    expect(
      updateParkingSpaceStatusSchema.safeParse({ status: "out_of_service" })
        .success
    ).toBe(true)
    expect(
      updateParkingSpaceStatusSchema.safeParse({ status: "broken" }).success
    ).toBe(false)
  })
})
