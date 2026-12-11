import { useMemo, useState, type FormEvent } from "react"
import {
  createReservableSpace,
  replaceReservableSchedule,
  updateReservableSpace,
  type ReservableSpace,
  type SpacePolicyInput,
} from "../services/reservas-api"
import {
  defaultPolicy,
  initialDays,
  parseBlocks,
  weekdays,
  type DaySetup,
} from "../types/space-management-model"

export function useSpaceManagementController({
  onOpenChange,
  condominiumId,
  onSaved,
}: {
  onOpenChange: (open: boolean) => void
  condominiumId: string
  onSaved: () => Promise<void>
}) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [policy, setPolicy] = useState<SpacePolicyInput>(defaultPolicy)
  const [days, setDays] = useState<DaySetup[]>(initialDays)
  const [createdSpaceId, setCreatedSpaceId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [togglingSpaceId, setTogglingSpaceId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const openDays = useMemo(() => days.filter((day) => day.isOpen), [days])

  function updatePolicy<TKind extends keyof SpacePolicyInput>(
    key: TKind,
    value: SpacePolicyInput[TKind]
  ) {
    setPolicy((current) => ({ ...current, [key]: value }))
  }

  function updateDay(dayOfWeek: number, next: Partial<DaySetup>) {
    setDays((current) =>
      current.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...next } : day
      )
    )
  }

  function buildSchedule() {
    if (openDays.length === 0) {
      throw new Error(
        "Abre al menos un día para que el espacio acepte reservas."
      )
    }
    if (policy.minDurationMinutes > policy.maxDurationMinutes) {
      throw new Error(
        "La duración máxima debe ser igual o mayor que la mínima."
      )
    }
    if (
      policy.maxPeople > policy.physicalCapacity ||
      policy.maxPeople > policy.maxConcurrentPeople
    ) {
      throw new Error(
        "El máximo de personas por reserva no puede exceder la capacidad física ni la capacidad simultánea."
      )
    }

    return days.map((day) => {
      if (!day.isOpen)
        return { dayOfWeek: day.dayOfWeek, mode: "closed" as const }
      if (day.opensAt >= day.closesAt) {
        throw new Error(
          `${weekdays[day.dayOfWeek - 1]} debe cerrar después de abrir.`
        )
      }
      const minutesOpen = (time: string) => {
        const [hour, minute] = time.split(":").map(Number)
        return hour * 60 + minute
      }
      if (
        policy.blockMode === "hourly" &&
        (minutesOpen(day.closesAt) - minutesOpen(day.opensAt)) % 60 !== 0
      ) {
        throw new Error(
          `${weekdays[day.dayOfWeek - 1]} debe abrir por un número entero de horas.`
        )
      }
      const blocks =
        policy.blockMode === "predefined"
          ? parseBlocks(day.blocks).sort((left, right) =>
              left.opensAt.localeCompare(right.opensAt)
            )
          : []
      if (policy.blockMode === "predefined" && blocks.length === 0) {
        throw new Error(
          `Agrega al menos un bloque para ${weekdays[day.dayOfWeek - 1]}.`
        )
      }
      if (
        blocks.some(
          (block) =>
            block.opensAt < day.opensAt || block.closesAt > day.closesAt
        )
      ) {
        throw new Error(
          `Los bloques de ${weekdays[day.dayOfWeek - 1]} deben quedar dentro de su horario.`
        )
      }
      if (
        blocks.some(
          (block, index) =>
            index > 0 && blocks[index - 1].closesAt > block.opensAt
        )
      ) {
        throw new Error(
          `Los bloques de ${weekdays[day.dayOfWeek - 1]} no pueden superponerse.`
        )
      }
      return {
        dayOfWeek: day.dayOfWeek,
        mode: "available" as const,
        opensAt: day.opensAt,
        closesAt: day.closesAt,
        ...(policy.blockMode === "predefined" ? { blocks } : {}),
      }
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    let schedule: ReturnType<typeof buildSchedule>
    try {
      schedule = buildSchedule()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Revisa el horario semanal."
      )
      return
    }

    setIsSubmitting(true)
    try {
      let spaceId = createdSpaceId
      if (!spaceId) {
        const result = await createReservableSpace(condominiumId, {
          name,
          description: description.trim() || null,
          policy,
        })
        spaceId = result.space.id
        setCreatedSpaceId(spaceId)
      }

      await replaceReservableSchedule(condominiumId, spaceId, schedule)
      await updateReservableSpace(condominiumId, spaceId, { isActive: true })
      await onSaved()
      resetForm()
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar el espacio."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function toggleSpace(space: ReservableSpace) {
    setError(null)
    setTogglingSpaceId(space.id)
    try {
      await updateReservableSpace(condominiumId, space.id, {
        isActive: !space.isActive,
      })
      await onSaved()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el espacio."
      )
    } finally {
      setTogglingSpaceId(null)
    }
  }

  function resetForm() {
    setCreating(false)
    setName("")
    setDescription("")
    setPolicy(defaultPolicy())
    setDays(initialDays())
    setCreatedSpaceId(null)
    setError(null)
  }

  return {
    creating,
    setCreating,
    name,
    setName,
    description,
    setDescription,
    policy,
    updatePolicy,
    days,
    updateDay,
    createdSpaceId,
    isSubmitting,
    togglingSpaceId,
    error,
    setError,
    submit,
    toggleSpace,
    resetForm,
  }
}
