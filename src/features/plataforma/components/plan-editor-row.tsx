import { useEffect, useState, type FormEvent } from "react"
import { LoaderCircle } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { PlatformPlan } from "../services/plataforma-api"

export function PlanEditorRow({
  plan,
  onSave,
}: {
  plan: PlatformPlan
  onSave: (
    planId: string,
    input: {
      name: string
      maxSeats: number | null
      isDefault: boolean
      isActive: boolean
    }
  ) => Promise<void>
}) {
  const [name, setName] = useState(plan.name)
  const [unlimited, setUnlimited] = useState(plan.maxSeats === null)
  const [seatsText, setSeatsText] = useState(
    plan.maxSeats === null ? "25" : String(plan.maxSeats)
  )
  const [isDefault, setIsDefault] = useState(plan.isDefault)
  const [isActive, setIsActive] = useState(plan.isActive)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setName(plan.name)
    setUnlimited(plan.maxSeats === null)
    setSeatsText(plan.maxSeats === null ? "25" : String(plan.maxSeats))
    setIsDefault(plan.isDefault)
    setIsActive(plan.isActive)
  }, [plan])
  const parsedSeats = unlimited ? null : Number.parseInt(seatsText, 10)
  const seatsValid =
    parsedSeats === null || (Number.isInteger(parsedSeats) && parsedSeats >= 1)
  const dirty =
    name.trim() !== plan.name ||
    parsedSeats !== plan.maxSeats ||
    isDefault !== plan.isDefault ||
    isActive !== plan.isActive
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!seatsValid || !name.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave(plan.id, {
        name: name.trim(),
        maxSeats: parsedSeats,
        isDefault,
        isActive,
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el plan."
      )
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{plan.name}</span>
          <Badge variant="outline" radius="full">
            {plan.code}
          </Badge>
          {plan.isDefault && (
            <Badge variant="primary-light" radius="full">
              Por defecto
            </Badge>
          )}
          {!plan.isActive && (
            <Badge variant="secondary" radius="full">
              Inactivo
            </Badge>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          {plan.maxSeats === null
            ? "Asientos ilimitados"
            : `${plan.maxSeats} asientos`}
        </span>
      </div>
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_10rem_auto_auto_auto]">
        <Field>
          <FieldLabel htmlFor={`plan-name-${plan.id}`}>Nombre</FieldLabel>
          <Input
            id={`plan-name-${plan.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
            required
          />
        </Field>
        <Field data-invalid={!seatsValid}>
          <FieldLabel htmlFor={`plan-seats-${plan.id}`}>Asientos</FieldLabel>
          <Input
            id={`plan-seats-${plan.id}`}
            type="number"
            min={1}
            max={100000}
            value={seatsText}
            onChange={(event) => setSeatsText(event.target.value)}
            disabled={saving || unlimited}
          />
        </Field>
        <label className="flex h-9 items-center gap-2 text-xs font-medium">
          <Switch
            checked={unlimited}
            onCheckedChange={setUnlimited}
            disabled={saving}
          />
          Ilimitado
        </label>
        <label className="flex h-9 items-center gap-2 text-xs font-medium">
          <Switch
            checked={isDefault}
            onCheckedChange={setIsDefault}
            disabled={saving}
          />
          Por defecto
        </label>
        <Button
          type="submit"
          disabled={saving || !dirty || !seatsValid || !name.trim()}
        >
          {saving && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          Guardar
        </Button>
      </div>
      {!seatsValid && (
        <FieldError>
          La cantidad de asientos debe ser mayor o igual a 1.
        </FieldError>
      )}
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}
