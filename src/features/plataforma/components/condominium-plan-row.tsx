import { useEffect, useState, type FormEvent } from "react"
import { Building2, LoaderCircle } from "lucide-react"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  PlatformCondominium,
  PlatformPlan,
} from "../services/plataforma-api"

export function CondominiumPlanRow({
  condominium,
  plans,
  onSave,
}: {
  condominium: PlatformCondominium
  plans: PlatformPlan[]
  onSave: (
    condominiumId: string,
    input: { planId: string | null; seatLimitOverride: number | null }
  ) => Promise<void>
}) {
  const [planId, setPlanId] = useState(condominium.planId ?? "__none__")
  const [overrideText, setOverrideText] = useState(
    condominium.seatLimitOverride === null
      ? ""
      : String(condominium.seatLimitOverride)
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setPlanId(condominium.planId ?? "__none__")
    setOverrideText(
      condominium.seatLimitOverride === null
        ? ""
        : String(condominium.seatLimitOverride)
    )
  }, [condominium.planId, condominium.seatLimitOverride])
  const parsedOverride =
    overrideText.trim() === "" ? null : Number.parseInt(overrideText, 10)
  const overrideValid =
    parsedOverride === null ||
    (Number.isInteger(parsedOverride) && parsedOverride >= 1)
  const selectedPlanId = planId === "__none__" ? null : planId
  const dirty =
    selectedPlanId !== condominium.planId ||
    parsedOverride !== condominium.seatLimitOverride
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!overrideValid || saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave(condominium.id, {
        planId: selectedPlanId,
        seatLimitOverride: parsedOverride,
      })
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el plan."
      )
    } finally {
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <IconTile variant="soft" size="sm" aria-hidden="true">
            <Building2 />
          </IconTile>
          <div className="grid gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{condominium.name}</span>
              <Badge variant="secondary" radius="full">
                {condominium.planName}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {condominium.owners.length > 0
                ? `Propietario: ${condominium.owners.map((o) => o.email).join(", ")}`
                : "Sin propietario activo"}
            </p>
          </div>
        </div>
        <Badge
          variant={
            condominium.seatLimit !== null &&
            condominium.usedSeats >= condominium.seatLimit
              ? "warning-light"
              : "outline"
          }
          radius="full"
        >
          {condominium.usedSeats} / {condominium.seatLimit ?? "∞"} asientos
        </Badge>
      </div>
      <SeatUsageBar
        usedSeats={condominium.usedSeats}
        seatLimit={condominium.seatLimit}
        activeMembers={condominium.activeMembers}
        activeInvitations={condominium.activeInvitations}
      />
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
        <Field>
          <FieldLabel>Plan contratado</FieldLabel>
          <Select
            value={planId}
            onValueChange={(value) => setPlanId(String(value))}
            disabled={saving}
          >
            <SelectTrigger aria-label={`Plan de ${condominium.name}`}>
              <SelectValue placeholder="Seleccionar plan">
                {(value) =>
                  value === "__none__"
                    ? "Sin plan asignado"
                    : plans.find((plan) => plan.id === value)
                      ? `${plans.find((plan) => plan.id === value)!.name} (${plans.find((plan) => plan.id === value)!.maxSeats ?? "∞"} asientos)`
                      : "Seleccionar plan"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {plans.map((plan) => (
                <SelectItem key={plan.id} value={plan.id}>
                  {plan.name} ({plan.maxSeats ?? "∞"} asientos)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={!overrideValid}>
          <FieldLabel htmlFor={`override-${condominium.id}`}>
            Tope manual (opcional)
          </FieldLabel>
          <Input
            id={`override-${condominium.id}`}
            type="number"
            min={1}
            max={100000}
            value={overrideText}
            onChange={(event) => setOverrideText(event.target.value)}
            placeholder="Usar límite del plan"
            disabled={saving}
          />
        </Field>
        <Button type="submit" disabled={saving || !dirty || !overrideValid}>
          {saving && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          Guardar
        </Button>
      </div>
      {!overrideValid && (
        <FieldError>
          El tope manual debe ser un entero mayor o igual a 1.
        </FieldError>
      )}
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}
