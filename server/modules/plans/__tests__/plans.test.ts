import { describe, expect, it } from "vitest"
import {
  DEFAULT_FALLBACK_SEATS,
  computeSeatMetrics,
  resolveSeatLimit,
} from "../service"
import {
  createPlanSchema,
  updateCondominiumPlanSchema,
  updatePlanSchema,
} from "../validation"

describe("plans & seats domain rules", () => {
  it("resolves seat limits prioritizing override, then plan, then fallback", () => {
    expect(
      resolveSeatLimit({
        seatLimitOverride: 25,
        planMaxSeats: 10,
        hasAssignedPlan: true,
        fallbackMaxSeats: 5,
        hasFallbackPlan: true,
      })
    ).toBe(25)

    expect(
      resolveSeatLimit({
        seatLimitOverride: null,
        planMaxSeats: null,
        hasAssignedPlan: true,
        fallbackMaxSeats: 5,
        hasFallbackPlan: true,
      })
    ).toBeNull()

    expect(
      resolveSeatLimit({
        seatLimitOverride: null,
        planMaxSeats: null,
        hasAssignedPlan: false,
        fallbackMaxSeats: null,
        hasFallbackPlan: false,
      })
    ).toBe(DEFAULT_FALLBACK_SEATS)
  })

  it("computes seat utilization and enforces limits without negative balances", () => {
    expect(
      computeSeatMetrics({
        seatLimit: 10,
        activeMembers: 6,
        activeInvitations: 3,
      })
    ).toEqual({
      usedSeats: 9,
      availableSeats: 1,
      isAtLimit: false,
    })

    expect(
      computeSeatMetrics({
        seatLimit: 10,
        activeMembers: 8,
        activeInvitations: 4,
      })
    ).toEqual({
      usedSeats: 12,
      availableSeats: 0,
      isAtLimit: true,
    })

    expect(
      computeSeatMetrics({
        seatLimit: null,
        activeMembers: 120,
        activeInvitations: 15,
      })
    ).toEqual({
      usedSeats: 135,
      availableSeats: null,
      isAtLimit: false,
    })
  })

  it("validates plan and condominium override payloads", () => {
    expect(
      createPlanSchema.safeParse({
        code: "  Pro_2026 ",
        name: "Plan Pro",
        maxSeats: 50,
      }).success
    ).toBe(true)

    expect(
      createPlanSchema.safeParse({
        code: "bad code!",
        name: "Invalid",
        maxSeats: 10,
      }).success
    ).toBe(false)

    expect(updatePlanSchema.safeParse({}).success).toBe(false)
    expect(
      updateCondominiumPlanSchema.safeParse({
        planId: null,
        seatLimitOverride: 12,
      }).success
    ).toBe(true)
  })
})
