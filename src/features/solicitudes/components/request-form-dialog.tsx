import { useEffect, useState, type FormEvent } from "react"
import { ClipboardPlus, LoaderCircle } from "lucide-react"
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
import type { RequestCategory, RequestUnit } from "../services/solicitudes-api"

export function RequestFormDialog({
  open,
  onOpenChange,
  categories,
  units,
  resident,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: RequestCategory[]
  units: RequestUnit[]
  resident: boolean
  saving: boolean
  onSave: (input: {
    title: string
    description: string
    categoryId: string
    unitId: string | null
  }) => Promise<void>
}) {
  const [categoryId, setCategoryId] = useState("")
  const [unitId, setUnitId] = useState("")
  const [error, setError] = useState<string | null>(null)
  const activeCategories = categories.filter(
    (category) => category.status === "active"
  )
  const activeUnits = units.filter((unit) => unit.status === "active")

  useEffect(() => {
    if (open) {
      setCategoryId(
        categories.find((category) => category.status === "active")?.id ?? ""
      )
      const availableUnits = units.filter((unit) => unit.status === "active")
      setUnitId(availableUnits.length === 1 ? availableUnits[0].id : "")
      setError(null)
    }
  }, [categories, open, units])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    try {
      await onSave({
        title: String(form.get("title") ?? "").trim(),
        description: String(form.get("description") ?? "").trim(),
        categoryId,
        unitId: unitId || null,
      })
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo crear la solicitud."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nueva solicitud</DialogTitle>
          <DialogDescription>
            Describe el caso y el equipo del condominio le dará seguimiento.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-1.5 text-sm font-medium">
            Asunto
            <Input
              name="title"
              required
              minLength={3}
              maxLength={160}
              placeholder="Ej. Filtración en el pasillo"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Categoría
            <Select
              required
              value={categoryId || null}
              onValueChange={(value) => setCategoryId(String(value ?? ""))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una categoría">
                  {(value: string | null) =>
                    value
                      ? (activeCategories.find((entry) => entry.id === value)
                          ?.name ?? value)
                      : "Selecciona una categoría"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {activeCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Unidad{resident ? "" : " · Opcional"}
            <Select
              required={resident}
              value={unitId || null}
              onValueChange={(value) => setUnitId(String(value ?? ""))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sin unidad asociada">
                  {(value: string | null) => {
                    if (!value) return "Sin unidad asociada"
                    const unit = activeUnits.find((entry) => entry.id === value)
                    return unit ? `${unit.building} · ${unit.number}` : value
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {activeUnits.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.building} · {unit.number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Descripción
            <Textarea
              name="description"
              required
              minLength={5}
              maxLength={5000}
              rows={5}
              placeholder="¿Qué ocurrió? ¿Dónde? ¿Desde cuándo?"
            />
          </label>
          {activeCategories.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No hay categorías disponibles para tu perfil.
            </p>
          )}
          {resident && activeUnits.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No tienes una unidad activa asignada. Contacta a la administración
              para continuar.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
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
            <Button
              type="submit"
              disabled={
                saving ||
                activeCategories.length === 0 ||
                (resident && activeUnits.length === 0)
              }
            >
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <ClipboardPlus aria-hidden="true" />
              )}
              Crear solicitud
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

