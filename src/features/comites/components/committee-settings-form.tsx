import type { FormEvent } from "react"
import { Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function CommitteeSettingsForm({
  name,
  onNameChange,
  administrativeReports,
  onAdministrativeReportsChange,
  financialReports,
  onFinancialReportsChange,
  saving,
  onSubmit,
}: {
  name: string
  onNameChange: (name: string) => void
  administrativeReports: boolean
  onAdministrativeReportsChange: (enabled: boolean) => void
  financialReports: boolean
  onFinancialReportsChange: (enabled: boolean) => void
  saving: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-medium">
          Nombre del comité
          <Input
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            required
            minLength={2}
            maxLength={120}
          />
        </label>
        <Button type="submit" variant="outline" disabled={saving}>
          <Save aria-hidden="true" />
          Guardar ajustes
        </Button>
      </div>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
        <legend className="mb-2 text-sm font-medium">
          Permisos de informes
        </legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={administrativeReports}
            onChange={(event) =>
              onAdministrativeReportsChange(event.target.checked)
            }
            className="accent-primary"
          />
          Administrativos
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={financialReports}
            onChange={(event) => onFinancialReportsChange(event.target.checked)}
            className="accent-primary"
          />
          Financieros
        </label>
      </fieldset>
    </form>
  )
}
