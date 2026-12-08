import { useEffect, useMemo, useState, type FormEvent } from "react"
import { LoaderCircle, Users } from "lucide-react"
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
import type { ResidentRecipient } from "./mensajeria-api"

export function MailingListDialog({
  open,
  onOpenChange,
  residents,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  residents: ResidentRecipient[]
  saving: boolean
  onSave: (input: {
    name: string
    members: Array<{ membershipId: string }>
  }) => Promise<void>
}) {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const visibleResidents = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es")
    return normalized
      ? residents.filter((resident) =>
          (resident.name + " " + resident.email)
            .toLocaleLowerCase("es")
            .includes(normalized)
        )
      : residents
  }, [query, residents])

  useEffect(() => {
    if (open) {
      setQuery("")
      setSelected([])
      setError(null)
    }
  }, [open])

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selected.length === 0) {
      setError("Selecciona al menos un residente.")
      return
    }
    const form = new FormData(event.currentTarget)
    setError(null)
    try {
      await onSave({
        name: String(form.get("name") ?? "").trim(),
        members: selected.map((membershipId) => ({ membershipId })),
      })
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear la lista."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,54rem)] sm:max-w-2xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <DialogTitle>Nueva lista de correo</DialogTitle>
          <DialogDescription>
            Selecciona residentes activos. Se guardará una versión de la lista.
          </DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5 sm:p-6">
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre de la lista
              <Input
                name="name"
                required
                minLength={1}
                maxLength={120}
                placeholder="Ej. Residentes de Mirador"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Buscar residentes
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nombre o correo"
              />
            </label>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{selected.length} seleccionados</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setSelected(
                    selected.length === residents.length
                      ? []
                      : residents.map((resident) => resident.id)
                  )
                }
              >
                {selected.length === residents.length
                  ? "Quitar selección"
                  : "Seleccionar todos"}
              </Button>
            </div>
            {residents.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No hay residentes activos disponibles.
              </p>
            ) : (
              <div className="max-h-72 divide-y overflow-y-auto rounded-lg border">
                {visibleResidents.map((resident) => (
                  <label
                    key={resident.id}
                    className="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted/40"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(resident.id)}
                      onChange={() => toggle(resident.id)}
                      className="accent-primary"
                    />
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate text-sm font-medium">
                        {resident.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {resident.email}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || residents.length === 0}>
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <Users aria-hidden="true" />
              )}
              Crear lista
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
