import { useState, type FormEvent } from "react"
import { LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

export type CreatePlanInput = {
  code: string
  name: string
  description: string
  maxSeats: number | null
  isDefault: boolean
  isActive: boolean
}

export function CreatePlanDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (input: CreatePlanInput) => Promise<void>
}) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [unlimited, setUnlimited] = useState(false)
  const [maxSeatsText, setMaxSeatsText] = useState("15")
  const [isDefault, setIsDefault] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const maxSeats = unlimited ? null : Number.parseInt(maxSeatsText, 10)
    if (maxSeats !== null && (!Number.isInteger(maxSeats) || maxSeats < 1)) {
      setError("Indica un número válido de asientos.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onCreate({
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim(),
        maxSeats,
        isDefault,
        isActive: true,
      })
      setCode("")
      setName("")
      setDescription("")
      setUnlimited(false)
      setMaxSeatsText("15")
      setIsDefault(false)
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear el plan."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo plan</DialogTitle>
          <DialogDescription>
            Define el código y el límite de asientos (miembros activos +
            invitaciones activas).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <Field>
            <FieldLabel htmlFor="new-plan-code">Código</FieldLabel>
            <Input
              id="new-plan-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="ej. business"
              disabled={saving}
              required
            />
            <FieldDescription>
              Minúsculas, números, guiones o guiones bajos.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="new-plan-name">Nombre</FieldLabel>
            <Input
              id="new-plan-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="ej. Business"
              disabled={saving}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="new-plan-desc">Descripción</FieldLabel>
            <Input
              id="new-plan-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Opcional"
              disabled={saving}
            />
          </Field>
          <div className="flex flex-wrap items-end gap-4">
            <Field className="min-w-32 flex-1">
              <FieldLabel htmlFor="new-plan-seats">Asientos máximos</FieldLabel>
              <Input
                id="new-plan-seats"
                type="number"
                min={1}
                max={100000}
                value={maxSeatsText}
                onChange={(event) => setMaxSeatsText(event.target.value)}
                disabled={saving || unlimited}
              />
            </Field>
            <label className="flex h-9 items-center gap-2 text-sm">
              <Switch
                checked={unlimited}
                onCheckedChange={setUnlimited}
                disabled={saving}
              />
              Ilimitado
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={isDefault}
              onCheckedChange={setIsDefault}
              disabled={saving}
            />
            Asignar como plan por defecto para nuevos condominios
          </label>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !code.trim() || !name.trim()}
            >
              {saving && (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              )}
              Crear plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
