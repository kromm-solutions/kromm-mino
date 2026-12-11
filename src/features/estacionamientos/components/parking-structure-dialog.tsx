import { useEffect, useState } from "react"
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
import { Input } from "@/components/ui/input"
import {
  createParkingBuilding,
  createParkingSpace,
  type ParkingBuilding,
} from "../services/parking-api"

export function ParkingStructureDialog({
  condominiumId,
  building,
  open,
  onOpenChange,
  onSaved,
}: {
  condominiumId: string
  building: ParkingBuilding | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setValue("")
    setError(null)
  }, [building, open])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      if (building) {
        await createParkingSpace(condominiumId, building.id, value.trim())
      } else {
        await createParkingBuilding(condominiumId, value.trim())
      }
      await onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el cambio."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {building ? "Agregar espacio" : "Agregar edificio"}
          </DialogTitle>
          <DialogDescription>
            {building
              ? `Registra un espacio en ${building.name}.`
              : "Organiza los espacios de estacionamiento por edificio."}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-2 text-sm font-medium">
            {building ? "Código del espacio" : "Nombre del edificio"}
            <Input
              autoFocus
              maxLength={building ? 40 : 100}
              minLength={building ? 1 : 2}
              onChange={(event) => setValue(event.target.value)}
              placeholder={building ? "Ej. E-24" : "Ej. Torre Norte"}
              required
              value={value}
            />
          </label>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              disabled={saving}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancelar
            </Button>
            <Button disabled={saving || !value.trim()} type="submit">
              {saving && <LoaderCircle className="animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
