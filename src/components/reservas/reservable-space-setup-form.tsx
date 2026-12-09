import { AlertCircle, Check, LoaderCircle, Save } from "lucide-react"
import type { FormEvent } from "react"
import { Button } from "@/components/ui/button"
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
  Field,
  SpacePolicyFields,
} from "@/components/reservas/space-policy-fields"
import { WeeklyScheduleFields } from "@/components/reservas/weekly-schedule-fields"
import type { SpacePolicyInput } from "./reservas-api"
import type { DaySetup } from "./space-management-model"

export function ReservableSpaceSetupForm({
  name,
  onNameChange,
  description,
  onDescriptionChange,
  policy,
  onPolicyChange,
  days,
  onDayChange,
  createdSpaceId,
  isSubmitting,
  error,
  onSubmit,
  onBack,
}: {
  name: string
  onNameChange: (name: string) => void
  description: string
  onDescriptionChange: (description: string) => void
  policy: SpacePolicyInput
  onPolicyChange: <TKind extends keyof SpacePolicyInput>(
    key: TKind,
    value: SpacePolicyInput[TKind]
  ) => void
  days: DaySetup[]
  onDayChange: (dayOfWeek: number, next: Partial<DaySetup>) => void
  createdSpaceId: string | null
  isSubmitting: boolean
  error: string | null
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onBack: () => void
}) {
  const disabled = Boolean(createdSpaceId)

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1 pb-4">
        <section className="grid gap-3">
          <h3 className="text-sm font-semibold">Información del espacio</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre">
              <Input
                autoFocus
                maxLength={120}
                onChange={(event) => onNameChange(event.target.value)}
                required
                value={name}
                disabled={disabled}
              />
            </Field>
            <Field
              label="Huso horario"
              hint="Los horarios de reservas se mostrarán en este huso."
            >
              <Input
                maxLength={80}
                onChange={(event) =>
                  onPolicyChange("timezone", event.target.value)
                }
                required
                value={policy.timezone}
                disabled={disabled}
              />
            </Field>
          </div>
          <Field label="Descripción" hint="Opcional. Máximo 2.000 caracteres.">
            <Textarea
              maxLength={2000}
              onChange={(event) => onDescriptionChange(event.target.value)}
              value={description}
              disabled={disabled}
            />
          </Field>
          <Field label="Modalidad de reserva">
            <Select
              disabled={disabled}
              onValueChange={(value) =>
                onPolicyChange(
                  "blockMode",
                  value as SpacePolicyInput["blockMode"]
                )
              }
              value={policy.blockMode}
            >
              <SelectTrigger className="w-full" size="sm">
                <SelectValue>
                  {() =>
                    policy.blockMode === "predefined"
                      ? "Bloques definidos"
                      : "Por hora"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hourly">Por hora</SelectItem>
                <SelectItem value="predefined">Bloques definidos</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </section>

        <SpacePolicyFields
          policy={policy}
          onPolicyChange={onPolicyChange}
          disabled={disabled}
        />

        <WeeklyScheduleFields
          days={days}
          blockMode={policy.blockMode}
          disabled={disabled}
          onDayChange={onDayChange}
        />

        {createdSpaceId && (
          <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-warning"
            />
            El espacio se creó como inactivo; al guardar de nuevo se completará
            el horario y se intentará activarlo.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t bg-background pt-4">
        <Button
          disabled={isSubmitting || disabled}
          onClick={onBack}
          type="button"
          variant="outline"
        >
          Volver
        </Button>
        <Button
          disabled={isSubmitting || !name.trim() || !policy.terms.trim()}
          type="submit"
        >
          {isSubmitting ? (
            <LoaderCircle className="animate-spin" />
          ) : createdSpaceId ? (
            <Check />
          ) : (
            <Save />
          )}
          {createdSpaceId
            ? "Completar configuración"
            : "Crear y activar espacio"}
        </Button>
      </div>
    </form>
  )
}
