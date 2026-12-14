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
import type {
  RequestCategory,
  RequestUnit,
} from "@/components/solicitudes/solicitudes-api"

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
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,48rem)] sm:max-w-xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <DialogTitle>Nueva solicitud</DialogTitle>
          <DialogDescription>
            Describe el caso y el equipo del condominio le dará seguimiento.
          </DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5 sm:p-6">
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
                  <SelectValue placeholder="Selecciona una categoría" />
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
                  <SelectValue placeholder="Sin unidad asociada" />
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
                No tienes una unidad activa asignada. Contacta a la
                administración para continuar.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="mx-0 mb-0 shrink-0 rounded-none px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:rounded-b-xl sm:px-6 sm:pb-4">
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
