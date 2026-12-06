import type { ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { SpacePolicyInput } from "@/components/reservas/reservas-api"

export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
      {hint && (
        <span className="text-xs font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </label>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  hint,
  disabled = false,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  hint?: string
  disabled?: boolean
}) {
  return (
    <Field label={label} hint={hint}>
      <Input
        disabled={disabled}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        required
        type="number"
        value={value}
      />
    </Field>
  )
}

export function SpacePolicyFields({
  policy,
  onPolicyChange,
  disabled,
}: {
  policy: SpacePolicyInput
  onPolicyChange: <TKey extends keyof SpacePolicyInput>(
    key: TKey,
    value: SpacePolicyInput[TKey]
  ) => void
  disabled: boolean
}) {
  return (
    <section className="grid gap-3 border-t pt-4">
      <div>
        <h3 className="text-sm font-semibold">Reglas y capacidad</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Valores iniciales sugeridos; ajústalos a las reglas de este
          condominio.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField
          label="Duración mínima (minutos)"
          value={policy.minDurationMinutes}
          onChange={(value) => onPolicyChange("minDurationMinutes", value)}
          min={1}
          disabled={disabled}
        />
        <NumberField
          label="Duración máxima (minutos)"
          value={policy.maxDurationMinutes}
          onChange={(value) => onPolicyChange("maxDurationMinutes", value)}
          min={1}
          disabled={disabled}
        />
        <NumberField
          label="Máximo de personas por reserva"
          value={policy.maxPeople}
          onChange={(value) => onPolicyChange("maxPeople", value)}
          min={1}
          disabled={disabled}
        />
        <NumberField
          label="Capacidad física del espacio"
          value={policy.physicalCapacity}
          onChange={(value) => onPolicyChange("physicalCapacity", value)}
          min={1}
          disabled={disabled}
        />
        <NumberField
          label="Personas permitidas a la vez"
          value={policy.maxConcurrentPeople}
          onChange={(value) => onPolicyChange("maxConcurrentPeople", value)}
          min={1}
          disabled={disabled}
        />
        <NumberField
          label="Separación mínima entre inicios (minutos)"
          value={policy.minMinutesBetweenStarts}
          onChange={(value) => onPolicyChange("minMinutesBetweenStarts", value)}
          disabled={disabled}
        />
      </div>
      <details className="rounded-lg border px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium">
          Límites por filial y horario
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <NumberField
            label="Reservas máximas por filial al día"
            value={policy.maxReservationsPerBranchPerDay}
            onChange={(value) =>
              onPolicyChange("maxReservationsPerBranchPerDay", value)
            }
            disabled={disabled}
          />
          <NumberField
            label="Reservas máximas por filial a la semana"
            value={policy.maxReservationsPerBranchPerWeek}
            onChange={(value) =>
              onPolicyChange("maxReservationsPerBranchPerWeek", value)
            }
            disabled={disabled}
          />
          <NumberField
            label="Reservas máximas por filial al año"
            value={policy.maxReservationsPerYear}
            onChange={(value) =>
              onPolicyChange("maxReservationsPerYear", value)
            }
            disabled={disabled}
          />
          <NumberField
            label="Reservas máximas por bloque horario"
            value={policy.maxReservationsPerSlot}
            onChange={(value) =>
              onPolicyChange("maxReservationsPerSlot", value)
            }
            disabled={disabled}
          />
        </div>
      </details>
      <label className="flex items-start gap-2 text-sm">
        <input
          checked={policy.requiresApproval}
          className="mt-0.5 accent-primary"
          disabled={disabled}
          onChange={(event) =>
            onPolicyChange("requiresApproval", event.target.checked)
          }
          type="checkbox"
        />
        <span>Solicitar aprobación del equipo administrador</span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input
          checked={policy.allowHolidayBookings}
          className="mt-0.5 accent-primary"
          disabled={disabled}
          onChange={(event) =>
            onPolicyChange("allowHolidayBookings", event.target.checked)
          }
          type="checkbox"
        />
        <span>Permitir reservas en feriados registrados</span>
      </label>
      <Field label="Condiciones de uso">
        <Textarea
          maxLength={10000}
          minLength={1}
          onChange={(event) => onPolicyChange("terms", event.target.value)}
          required
          value={policy.terms}
          disabled={disabled}
        />
      </Field>
    </section>
  )
}
