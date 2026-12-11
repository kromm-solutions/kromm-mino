import { useState, type FormEvent, type ReactNode } from "react"
import { Building2, LoaderCircle } from "lucide-react"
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
import type { Filial, FilialInput } from "../services/filiales-api"
import { saveFilial } from "../services/filiales-api"

export function UnitFormDialog({
  condominiumId,
  filial,
  open,
  onOpenChange,
  onSaved,
}: {
  condominiumId: string
  filial: Filial | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const form = new FormData(event.currentTarget)
    const building = String(form.get("building") ?? "").trim()
    const number = String(form.get("number") ?? "").trim()
    const rawFloor = String(form.get("floor") ?? "").trim()
    const input: FilialInput = {
      building,
      number,
      code: String(form.get("code") ?? "").trim() || `${building}-${number}`,
      area: String(form.get("area") ?? "0").trim(),
      coefficient: String(form.get("coefficient") ?? "0").trim(),
      status: form.get("status") === "inactive" ? "inactive" : "active",
      floor: rawFloor ? Number(rawFloor) : null,
    }

    try {
      await saveFilial(condominiumId, input, filial?.id)
      await onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar la filial."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(90dvh,760px)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{filial ? "Editar filial" : "Nueva filial"}</DialogTitle>
          <DialogDescription>
            Mantén el código, área y coeficiente de la unidad actualizados.
          </DialogDescription>
        </DialogHeader>
        <form
          key={filial?.id ?? "new"}
          className="grid gap-4"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Edificio">
              <Input
                name="building"
                required
                maxLength={80}
                defaultValue={filial?.building ?? "Principal"}
              />
            </Field>
            <Field label="Número de unidad">
              <Input
                name="number"
                required
                maxLength={40}
                defaultValue={filial?.number ?? ""}
              />
            </Field>
            <Field label="Código de filial">
              <Input
                name="code"
                maxLength={120}
                defaultValue={filial?.code ?? ""}
                placeholder="Se genera con edificio y número"
              />
            </Field>
            <Field label="Piso">
              <Input
                name="floor"
                type="number"
                step={1}
                min={-5}
                max={200}
                defaultValue={filial?.floor ?? ""}
              />
            </Field>
            <Field label="Área en m²">
              <Input
                name="area"
                inputMode="decimal"
                pattern="(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?"
                defaultValue={filial?.area ?? "0.00"}
              />
            </Field>
            <Field label="Coeficiente porcentual">
              <Input
                name="coefficient"
                inputMode="decimal"
                pattern="(?:0|[1-9]\d{0,2})(?:\.\d{1,10})?"
                defaultValue={filial?.coefficient ?? "0"}
              />
            </Field>
            {filial && (
              <Field label="Estado">
                <Select name="status" defaultValue={filial.status}>
                  <SelectTrigger className="w-full" size="sm">
                    <SelectValue>
                      {(value) =>
                        value === "inactive" ? "Inactiva" : "Activa"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Activa</SelectItem>
                    <SelectItem value="inactive">Inactiva</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <Building2 aria-hidden="true" />
              )}
              {filial ? "Guardar cambios" : "Crear filial"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}
