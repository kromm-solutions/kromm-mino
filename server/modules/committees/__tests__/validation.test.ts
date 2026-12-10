import { describe, expect, it } from "vitest"
import { createCommitteeSchema, updateCommitteeSchema } from "../validation"

describe("committees validation schemas", () => {
  const memberA = "11111111-1111-4111-8111-111111111111"
  const memberB = "22222222-2222-4222-8222-222222222222"

  it("requires at least one report permission and unique unit owners", () => {
    expect(
      createCommitteeSchema.safeParse({
        name: "Comité Financiero",
        administrativeReports: false,
        financialReports: true,
        members: [{ unitMembershipId: memberA }, { unitMembershipId: memberB }],
      }).success
    ).toBe(true)

    expect(
      createCommitteeSchema.safeParse({
        name: "Sin permisos",
        administrativeReports: false,
        financialReports: false,
        members: [{ unitMembershipId: memberA }],
      }).success
    ).toBe(false)

    expect(
      createCommitteeSchema.safeParse({
        name: "Miembro duplicado",
        administrativeReports: true,
        financialReports: false,
        members: [{ unitMembershipId: memberA }, { unitMembershipId: memberA }],
      }).success
    ).toBe(false)
  })

  it("rejects empty update payloads and invalid validity intervals", () => {
    expect(updateCommitteeSchema.safeParse({}).success).toBe(false)
    expect(
      createCommitteeSchema.safeParse({
        name: "Comité válido",
        administrativeReports: true,
        financialReports: false,
        members: [
          {
            unitMembershipId: memberA,
            validFrom: "2026-12-10T00:00:00Z",
            validUntil: "2026-12-05T00:00:00Z",
          },
        ],
      }).success
    ).toBe(false)
  })
})
