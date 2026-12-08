import { Input } from "@/components/ui/input"
import { Field } from "@/components/reservas/space-policy-fields"
import {
  type DaySetup,
  weekdays,
} from "@/components/reservas/space-management-model"
import type { SpacePolicyInput } from "@/components/reservas/reservas-api"

export function WeeklyScheduleFields({
  days,
  blockMode,
  disabled,
  onDayChange,
}: {
  days: DaySetup[]
  blockMode: SpacePolicyInput["blockMode"]
  disabled: boolean
  onDayChange: (dayOfWeek: number, next: Partial<DaySetup>) => void
}) {
  return (
    <section className="grid gap-3 border-t pt-4">
      <div>
        <h3 className="text-sm font-semibold">Horario semanal</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Selecciona al menos un día y define sus horas.
        </p>
      </div>
      <div className="grid gap-2">
        {days.map((day) => (
          <div
            key={day.dayOfWeek}
            className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(100px,1fr)_1fr_1fr] sm:items-center"
          >
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                checked={day.isOpen}
                className="accent-primary"
                disabled={disabled}
                onChange={(event) =>
                  onDayChange(day.dayOfWeek, { isOpen: event.target.checked })
                }
                type="checkbox"
              />
              {weekdays[day.dayOfWeek - 1]}
            </label>
            {day.isOpen ? (
              <>
                <Field label="Desde">
                  <Input
                    disabled={disabled}
                    onChange={(event) =>
                      onDayChange(day.dayOfWeek, {
                        opensAt: event.target.value,
                      })
                    }
                    required
                    type="time"
                    value={day.opensAt}
                  />
                </Field>
                <Field label="Hasta">
                  <Input
                    disabled={disabled}
                    onChange={(event) =>
                      onDayChange(day.dayOfWeek, {
                        closesAt: event.target.value,
                      })
                    }
                    required
                    type="time"
                    value={day.closesAt}
                  />
                </Field>
                {blockMode === "predefined" && (
                  <div className="sm:col-span-3">
                    <Field
                      label="Bloques reservables"
                      hint="Ejemplo: 09:00-10:00, 10:00-11:00"
                    >
                      <Input
                        disabled={disabled}
                        onChange={(event) =>
                          onDayChange(day.dayOfWeek, {
                            blocks: event.target.value,
                          })
                        }
                        required
                        placeholder="09:00-10:00, 10:00-11:00"
                        value={day.blocks}
                      />
                    </Field>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Cerrado
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
