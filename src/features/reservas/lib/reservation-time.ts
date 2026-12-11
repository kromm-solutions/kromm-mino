export function dateInTimezone(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

export function nextDate(date: string) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + 1)
  return value.toISOString().slice(0, 10)
}

export function zonedDateTimeToIso(
  date: string,
  time: string,
  timezone: string
) {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  const desired = Date.UTC(year, month - 1, day, hour, minute)
  let instant = desired
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })

  for (let index = 0; index < 5; index += 1) {
    const parts = formatter.formatToParts(new Date(instant))
    const part = (type: string) =>
      Number(parts.find((item) => item.type === type)?.value)
    const observed = Date.UTC(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute")
    )
    const difference = desired - observed
    if (difference === 0) break
    instant += difference
  }

  const resolved = formatter.formatToParts(new Date(instant))
  const value = (type: string) =>
    resolved.find((item) => item.type === type)?.value
  if (
    value("year") !== String(year) ||
    value("month") !== String(month).padStart(2, "0") ||
    value("day") !== String(day).padStart(2, "0") ||
    value("hour") !== String(hour).padStart(2, "0") ||
    value("minute") !== String(minute).padStart(2, "0")
  ) {
    throw new Error("La hora elegida no existe en el huso horario del espacio.")
  }
  return new Date(instant).toISOString()
}

export function formatReservationTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat("es", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value))
}

export function timeMinutes(time: string) {
  const [hour, minute] = time.split(":").map(Number)
  return hour * 60 + minute
}

export function minutesTime(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`
}
