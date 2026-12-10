import { describe, expect, it } from "vitest"
import {
  addDays,
  getDayRange,
  getLocalDateTime,
  getWeekRangeMonday,
  getYearRange,
  localDateTimeToUtc,
} from "../time"
import { createSpaceSchema, dayScheduleSchema } from "../validation"

describe("reservation time & policy validation", () => {
  it("converts local Costa Rica timestamps cleanly across UTC boundary", () => {
    const utc = localDateTimeToUtc("2026-07-15", "18:30", "America/Costa_Rica")
    expect(utc.toISOString()).toBe("2026-07-16T00:30:00.000Z")

    const local = getLocalDateTime(utc, "America/Costa_Rica")
    expect(local).toEqual({
      date: "2026-07-15",
      time: "18:30",
      dayOfWeek: 3,
    })
  })

  it("builds day, Monday-anchored week, and year ranges", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01")

    const dayRange = getDayRange("2026-07-15", "UTC")
    expect(dayRange.start.toISOString()).toBe("2026-07-15T00:00:00.000Z")
    expect(dayRange.end.toISOString()).toBe("2026-07-16T00:00:00.000Z")

    const weekRange = getWeekRangeMonday("2026-07-15", "UTC")
    expect(weekRange.start.toISOString()).toBe("2026-07-13T00:00:00.000Z")
    expect(weekRange.end.toISOString()).toBe("2026-07-20T00:00:00.000Z")

    const yearRange = getYearRange("2026-07-15", "UTC")
    expect(yearRange.start.toISOString()).toBe("2026-01-01T00:00:00.000Z")
    expect(yearRange.end.toISOString()).toBe("2027-01-01T00:00:00.000Z")
  })

  it("rejects inverted durations and invalid closed day hours", () => {
    const invalidPolicy = createSpaceSchema.safeParse({
      name: "Salón Comunal",
      policy: {
        timezone: "America/Costa_Rica",
        blockMode: "hourly",
        minDurationMinutes: 120,
        maxDurationMinutes: 60,
        maxPeople: 20,
        physicalCapacity: 25,
        maxConcurrentPeople: 25,
        maxReservationsPerBranchPerDay: 1,
        maxReservationsPerBranchPerWeek: 2,
        maxReservationsPerYear: 10,
        minMinutesBetweenStarts: 0,
        maxReservationsPerSlot: 1,
        requiresApproval: true,
        allowHolidayBookings: false,
        terms: "Reglamento interno",
      },
    })
    expect(invalidPolicy.success).toBe(false)

    expect(
      dayScheduleSchema.safeParse({
        dayOfWeek: 7,
        mode: "closed",
        opensAt: "08:00",
        closesAt: "18:00",
      }).success
    ).toBe(false)
  })
})
