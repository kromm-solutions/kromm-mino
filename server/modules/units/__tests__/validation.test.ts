import { describe, expect, it } from "vitest"
import {
  assignUnitMemberSchema,
  createUnitSchema,
  updateUnitSchema,
} from "../validation"

describe("units validation schemas", () => {
  it("validates unit area/coefficient precision and upper limit", () => {
    expect(
      createUnitSchema.safeParse({
        building: " Torre Norte ",
        number: " 101 ",
        area: "85.50",
        coefficient: "2.35",
        floor: 1,
      }).success
    ).toBe(true)

    expect(
      createUnitSchema.safeParse({
        number: "102",
        coefficient: "100.5",
      }).success
    ).toBe(false)
  })

  it("rejects empty updates and validates unit assignment email/date bounds", () => {
    expect(updateUnitSchema.safeParse({}).success).toBe(false)

    const validAssign = assignUnitMemberSchema.safeParse({
      email: "  RESIDENTE@Krommino.CR ",
      role: "resident",
      validFrom: "2026-12-01T00:00:00Z",
      validUntil: "2026-12-31T00:00:00Z",
    })
    expect(validAssign.success).toBe(true)
    if (validAssign.success) {
      expect(validAssign.data.email).toBe("residente@krommino.cr")
    }

    expect(
      assignUnitMemberSchema.safeParse({
        email: "residente@krommino.cr",
        role: "owner",
        validFrom: "2026-12-10T00:00:00Z",
        validUntil: "2026-12-05T00:00:00Z",
      }).success
    ).toBe(false)
  })
})
