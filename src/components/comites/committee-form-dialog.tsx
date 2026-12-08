import { useEffect, useState, type FormEvent } from "react"
import { LoaderCircle, Plus } from "lucide-react"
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
import type { CommitteeOwner } from "./comites-api"

export function CommitteeFormDialog({
  open,
  onOpenChange,
  owners,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  owners: CommitteeOwner[]
  saving: boolean
  onSave: (input: {
    name: string
    administrativeReports: boolean
    financialReports: boolean
    members: Array<{ unitMembershipId: string }>
  }) => Promise<void>
}) {
  const [selectedOwners, setSelectedOwners] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setSelectedOwners([])
      setError(null)
    }
  }, [open])

  function toggleOwner(ownerId: string) {
    setSelectedOwners((current) =>
      current.includes(ownerId)
        ? current.filter((id) => id !== ownerId)
        : [...current, ownerId]
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const administrativeReports = form.get("administrativeReports") === "on"
    const financialReports = form.get("financialReports") === "on"
    if (!administrativeReports && !financialReports) {
      setError("Activa al menos un permiso de informes.")
      return
    }
    if (selectedOwners.length === 0) {
      setError("Selecciona al menos un propietario vigente.")
      return
    }
    setError(null)
    try {
      await onSave({
        name: String(form.get("name") ?? "").trim(),
        administrativeReports,
        financialReports,
        members: selectedOwners.map((unitMembershipId) => ({
          unitMembershipId,
        })),
      })
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear el comité."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,52rem)] sm:max-w-2xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <DialogTitle>Crear comité</DialogTitle>
          <DialogDescription>
            Define qué informes podrá consultar y agrega al menos un propietario
            vigente.
          </DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="grid flex-1 content-start gap-5 overflow-y-auto p-5 sm:p-6">
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre del comité
              <Input
                name="name"
                required
                minLength={2}
                maxLength={120}
                placeholder="Ej. Comité de finanzas"
              />
            </label>
            <fieldset className="grid gap-3">
              <legend className="text-sm font-medium">
                Permisos de informes
              </legend>
              <label className="flex items-start gap-2 text-sm">
                <input
                  name="administrativeReports"
                  type="checkbox"
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="block font-medium">
                    Informes administrativos
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Acceso a informes de administración.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input
                  name="financialReports"
                  type="checkbox"
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="block font-medium">
                    Informes financieros
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Acceso a informes de finanzas.
                  </span>
                </span>
              </label>
            </fieldset>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">
                Propietarios del comité
              </legend>
              {owners.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No hay propietarios con una asignación vigente a una unidad
                  activa.
                </p>
              ) : (
                <div className="max-h-64 divide-y overflow-y-auto rounded-lg border">
                  {owners.map((owner) => (
                    <label
                      key={owner.id}
                      className="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted/40"
                    >
                      <input
                        type="checkbox"
                        checked={selectedOwners.includes(owner.id)}
                        onChange={() => toggleOwner(owner.id)}
                        className="accent-primary"
                      />
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-sm font-medium">
                          {owner.name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {owner.email} · {owner.building} · {owner.number}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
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
            <Button type="submit" disabled={saving || owners.length === 0}>
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              Crear comité
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
