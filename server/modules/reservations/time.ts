export type LocalDateTime = {
  date: string
  time: string
  dayOfWeek: number
}

const weekdays: Record<string, number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
}

export function getLocalDateTime(value: Date, timezone: string): LocalDateTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "long",
  }).formatToParts(value)
  const fields = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  )

  return {
    date: `${fields.year}-${fields.month}-${fields.day}`,
    time: `${fields.hour}:${fields.minute}`,
    dayOfWeek: weekdays[fields.weekday] ?? 1,
  }
}

export function getDayRange(date: string, timezone: string) {
  const nextDay = addDays(date, 1)
  return {
    start: localDateTimeToUtc(date, "00:00", timezone),
    end: localDateTimeToUtc(nextDay, "00:00", timezone),
  }
}

export function getWeekRangeMonday(date: string, timezone: string) {
  const dayOfWeek = getLocalDateTime(
    localDateTimeToUtc(date, "12:00", timezone),
    timezone
  ).dayOfWeek
  const monday = addDays(date, -(dayOfWeek - 1))
  const nextMonday = addDays(monday, 7)
  return {
    start: localDateTimeToUtc(monday, "00:00", timezone),
    end: localDateTimeToUtc(nextMonday, "00:00", timezone),
  }
}

export function getYearRange(date: string, timezone: string) {
  const year = Number(date.slice(0, 4))
  return {
    start: localDateTimeToUtc(`${year}-01-01`, "00:00", timezone),
    end: localDateTimeToUtc(`${year + 1}-01-01`, "00:00", timezone),
  }
}

export function localDateTimeToUtc(
  date: string,
  time: string,
  timezone: string
) {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  const desired = Date.UTC(year, month - 1, day, hour, minute)
  let instant = desired

  for (let index = 0; index < 4; index += 1) {
    const local = getLocalDateTime(new Date(instant), timezone)
    const [localYear, localMonth, localDay] = local.date.split("-").map(Number)
    const [localHour, localMinute] = local.time.split(":").map(Number)
    const observed = Date.UTC(
      localYear,
      localMonth - 1,
      localDay,
      localHour,
      localMinute
    )
    const difference = desired - observed
    if (difference === 0) break
    instant += difference
  }

  return new Date(instant)
}

export function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number)
  const value = new Date(Date.UTC(year, month - 1, day + days))
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(value.getUTCDate()).padStart(2, "0")}`
}

export function minutesBetween(start: string, end: string) {
  const [startHour, startMinute] = start.split(":").map(Number)
  const [endHour, endMinute] = end.split(":").map(Number)
  return endHour * 60 + endMinute - (startHour * 60 + startMinute)
}
