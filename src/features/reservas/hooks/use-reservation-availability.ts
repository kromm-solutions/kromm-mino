import { useEffect, useMemo, useState } from "react"
import {
  getAvailability,
  type Availability,
  type ReservableSpace,
} from "../services/reservas-api"
import {
  minutesTime,
  nextDate,
  timeMinutes,
  zonedDateTimeToIso,
} from "../lib/reservation-time"

export function useReservationAvailability({
  condominiumId,
  open,
  space,
  date,
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
}: {
  condominiumId: string
  open: boolean
  space: ReservableSpace | null
  date: string
  startTime: string
  endTime: string
  onStartTimeChange: (value: string) => void
  onEndTimeChange: (value: string) => void
}) {
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [availabilityError, setAvailabilityError] = useState<string | null>(
    null
  )
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false)
  const policy = space?.policy

  useEffect(() => {
    if (!open || !space || !policy || !date) {
      setAvailability(null)
      return
    }
    let current = true
    setIsLoadingAvailability(true)
    setAvailabilityError(null)
    const from = zonedDateTimeToIso(date, "00:00", policy.timezone)
    const to = zonedDateTimeToIso(nextDate(date), "00:00", policy.timezone)
    void getAvailability(condominiumId, space.id, from, to)
      .then((value) => {
        if (current) setAvailability(value)
      })
      .catch((cause: unknown) => {
        if (current) {
          setAvailabilityError(
            cause instanceof Error
              ? cause.message
              : "No se pudo consultar la disponibilidad."
          )
        }
      })
      .finally(() => {
        if (current) setIsLoadingAvailability(false)
      })
    return () => {
      current = false
    }
  }, [condominiumId, date, open, policy, space])

  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay() || 7
  const daySchedule = availability?.schedule.find(
    (day) => day.dayOfWeek === dayOfWeek
  )
  const dayHolidays =
    availability?.holidays.filter((holiday) => holiday.day === date) ?? []
  const dayBookings = availability?.busyPeriods ?? []

  const candidateSlots = useMemo(() => {
    if (!policy || daySchedule?.mode !== "available" || !availability) return []
    if (dayHolidays.length > 0 && !policy.allowHolidayBookings) return []

    let proposed: Array<{ start: string; end: string }>
    if (policy.blockMode === "predefined") {
      proposed = (daySchedule.blocks ?? []).map((block) => ({
        start: block.opensAt.slice(0, 5),
        end: block.closesAt.slice(0, 5),
      }))
    } else {
      if (!daySchedule.opensAt || !daySchedule.closesAt) return []
      const opensAt = timeMinutes(daySchedule.opensAt.slice(0, 5))
      const closesAt = timeMinutes(daySchedule.closesAt.slice(0, 5))
      proposed = []
      for (let start = opensAt; start < closesAt; start += 60) {
        for (
          let duration = Math.ceil(policy.minDurationMinutes / 60) * 60;
          duration <= policy.maxDurationMinutes;
          duration += 60
        ) {
          const end = start + duration
          if (end <= closesAt) {
            proposed.push({ start: minutesTime(start), end: minutesTime(end) })
          }
        }
      }
    }

    return proposed.filter((slot) => {
      const duration = timeMinutes(slot.end) - timeMinutes(slot.start)
      if (
        duration < policy.minDurationMinutes ||
        duration > policy.maxDurationMinutes
      )
        return false
      try {
        const startAt = new Date(
          zonedDateTimeToIso(date, slot.start, policy.timezone)
        )
        const endAt = new Date(
          zonedDateTimeToIso(date, slot.end, policy.timezone)
        )
        return !availability.busyPeriods.some(
          (busy) =>
            new Date(busy.startAt) < endAt && new Date(busy.endAt) > startAt
        )
      } catch {
        return false
      }
    })
  }, [availability, dayHolidays, daySchedule, date, policy])

  const availableStartTimes = useMemo(
    () => [...new Set(candidateSlots.map((slot) => slot.start))],
    [candidateSlots]
  )
  const availableEndTimes = useMemo(
    () =>
      candidateSlots
        .filter((slot) => slot.start === startTime)
        .map((slot) => slot.end),
    [candidateSlots, startTime]
  )

  useEffect(() => {
    if (availableStartTimes.length === 0) {
      onStartTimeChange("")
      onEndTimeChange("")
      return
    }
    if (!availableStartTimes.includes(startTime)) {
      const firstStartTime = availableStartTimes[0]
      if (!firstStartTime) return
      onStartTimeChange(firstStartTime)
      onEndTimeChange("")
    }
  }, [availableStartTimes, onEndTimeChange, onStartTimeChange, startTime])

  useEffect(() => {
    if (availableEndTimes.length > 0 && !availableEndTimes.includes(endTime)) {
      const firstEndTime = availableEndTimes[0]
      if (firstEndTime) onEndTimeChange(firstEndTime)
    }
  }, [availableEndTimes, endTime, onEndTimeChange])

  return {
    availabilityError,
    availableEndTimes,
    availableStartTimes,
    candidateSlots,
    dayBookings,
    dayHolidays,
    daySchedule,
    isLoadingAvailability,
    policy,
  }
}
