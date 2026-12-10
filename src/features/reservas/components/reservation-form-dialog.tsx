import { useMemo, useState, type FormEvent } from "react"
import { AlertCircle, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  createReservation,
  type ReservableSpace,
  type ReservationUnit,
} from "../services/reservas-api"
import { ReservationAvailabilitySummary } from "./reservation-availability-summary"
import { dateInTimezone, zonedDateTimeToIso } from "../lib/reservation-time"
import { useReservationAvailability } from "../hooks/use-reservation-availability"

export function ReservationFormDialog({
  open,
  onOpenChange,
  condominiumId,
  spaces,
  units,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  spaces: ReservableSpace[]
  units: ReservationUnit[]
  onCreated: () => Promise<void>
}) {
  const [spaceId, setSpaceId] = useState("")
  const [unitId, setUnitId] = useState("")
  const [date, setDate] = useState(() =>
    dateInTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  )
  const [startTime, setStartTime] = useState("18:00")
  const [endTime, setEndTime] = useState("19:00")
  const [attendeeCount, setAttendeeCount] = useState("1")
  const [note, setNote] = useState("")
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const space = useMemo(
    () => spaces.find((item) => item.id === spaceId) ?? null,
    [spaceId, spaces]
  )
  const {
    availabilityError,
    availableEndTimes,
    availableStartTimes,
    candidateSlots,
    dayBookings,
    dayHolidays,
    daySchedule,
    isLoadingAvailability,
    policy,
  } = useReservationAvailability({
    condominiumId,
    open,
    space,
    date,
    startTime,
    endTime,
    onStartTimeChange: setStartTime,
    onEndTimeChange: setEndTime,
  })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      if (!space || !policy)
        throw new Error("El espacio no tiene una política disponible.")
      const startAt = zonedDateTimeToIso(date, startTime, policy.timezone)
      const endAt = zonedDateTimeToIso(date, endTime, policy.timezone)
      await createReservation(condominiumId, {
        spaceId: space.id,
        unitId,
        startAt,
        endAt,
        attendeeCount: Number(attendeeCount),
        acceptedPolicyVersion: policy.version,
        acceptTerms: true,
        note: note.trim() || null,
      })
      await onCreated()
      onOpenChange(false)
      setAcceptTerms(false)
      setNote("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo enviar la solicitud."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-hidden sm:max-w-xl">
        <form className="grid min-h-0 gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Nueva reserva</DialogTitle>
            <DialogDescription>
              Elige un espacio, un horario y la filial responsable. La
              disponibilidad se confirma al enviar.
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-4 flex max-h-[70vh] flex-col gap-4 overflow-y-auto px-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Espacio
              <Select
                onValueChange={(value) => setSpaceId(String(value ?? ""))}
                required
                value={spaceId || null}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona un espacio">
                    {(value: string | null) =>
                      value
                        ? (spaces.find((entry) => entry.id === value)?.name ??
                          value)
                        : "Selecciona un espacio"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {spaces.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Filial
              <Select
                onValueChange={(value) => setUnitId(String(value ?? ""))}
                required
                value={unitId || null}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona una filial">
                    {(value: string | null) => {
                      if (!value) return "Selecciona una filial"
                      const unit = units.find((entry) => entry.id === value)
                      return unit ? `${unit.building} · ${unit.number}` : value
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.building} · {unit.number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Fecha
              <Input
                min={policy ? dateInTimezone(policy.timezone) : undefined}
                onChange={(event) => setDate(event.target.value)}
                required
                type="date"
                value={date}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5 text-sm font-medium">
                Desde
                <Select
                  aria-label="Hora de inicio"
                  disabled={
                    isLoadingAvailability || availableStartTimes.length === 0
                  }
                  onValueChange={(value) => setStartTime(String(value ?? ""))}
                  required
                  value={startTime || null}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Elige una hora" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableStartTimes.map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Hasta
                <Select
                  aria-label="Hora de finalización"
                  disabled={availableEndTimes.length === 0}
                  onValueChange={(value) => setEndTime(String(value ?? ""))}
                  required
                  value={endTime || null}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Elige una hora" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableEndTimes.map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            </div>
            {policy && (
              <ReservationAvailabilitySummary
                policy={policy}
                schedule={daySchedule}
                holidays={dayHolidays}
                busyPeriods={dayBookings}
                loading={isLoadingAvailability}
                error={availabilityError}
                candidateSlotCount={candidateSlots.length}
              />
            )}

            <label className="grid gap-1.5 text-sm font-medium">
              Personas asistentes
              <Input
                max={policy?.maxPeople}
                min={1}
                onChange={(event) => setAttendeeCount(event.target.value)}
                required
                type="number"
                value={attendeeCount}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Nota{" "}
              <span className="font-normal text-muted-foreground">
                (opcional)
              </span>
              <Textarea
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                value={note}
              />
            </label>
            {policy && (
              <label className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                <input
                  checked={acceptTerms}
                  className="mt-0.5 accent-primary"
                  onChange={(event) => setAcceptTerms(event.target.checked)}
                  required
                  type="checkbox"
                />
                <span>
                  Acepto las condiciones de uso
                  <span className="mt-1 block text-xs whitespace-pre-wrap text-muted-foreground">
                    {policy.terms}
                  </span>
                </span>
              </label>
            )}
            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="mx-0 mb-0 flex-row rounded-none border-0 bg-transparent p-0">
            <Button
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancelar
            </Button>
            <Button
              disabled={
                isSubmitting ||
                !spaces.length ||
                !units.length ||
                !acceptTerms ||
                !candidateSlots.some(
                  (slot) => slot.start === startTime && slot.end === endTime
                )
              }
              type="submit"
            >
              {isSubmitting && (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              )}
              Enviar solicitud
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
