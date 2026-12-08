import { useEffect, useState, type FormEvent } from "react"
import { LoaderCircle, Save } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import type { MessageTemplate } from "./mensajeria-api"

export function MessageTemplateDialog({
  open,
  onOpenChange,
  template,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: MessageTemplate | null
  saving: boolean
  onSave: (
    input: { name: string; subject: string; body: string },
    template: MessageTemplate | null
  ) => Promise<void>
}) {
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) setError(null)
  }, [open, template])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    try {
      await onSave(
        {
          name: String(form.get("name") ?? "").trim(),
          subject: String(form.get("subject") ?? "").trim(),
          body: String(form.get("body") ?? "").trim(),
        },
        template
      )
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar la plantilla."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,54rem)] sm:max-w-2xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <DialogTitle>
            {template ? "Nueva versión de plantilla" : "Nueva plantilla"}
          </DialogTitle>
          <DialogDescription>
            {template
              ? "Guardará la versión " +
                (template.version + 1) +
                "; las campañas anteriores conservarán su contenido."
              : "Crea un mensaje reutilizable para las comunicaciones del condominio."}
          </DialogDescription>
        </DialogHeader>
        <form
          key={template?.id ?? "new"}
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={submit}
        >
          <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5 sm:p-6">
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre
              <Input
                name="name"
                required
                minLength={1}
                maxLength={120}
                defaultValue={template?.name ?? ""}
                placeholder="Ej. Aviso de mantenimiento"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Asunto
              <Input
                name="subject"
                required
                minLength={1}
                maxLength={200}
                defaultValue={template?.subject ?? ""}
                placeholder="Información importante para {{recipientName}}"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Contenido
              <Textarea
                name="body"
                required
                minLength={1}
                maxLength={20000}
                rows={10}
                defaultValue={template?.body ?? ""}
                placeholder={
                  "Hola {{recipientName}},\n\nTe compartimos una actualización de {{condominiumName}}."
                }
                className="min-h-56"
              />
            </label>
            <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Variables disponibles
              </p>
              <p className="mt-1">
                {"{{condominiumName}}"} · {"{{recipientName}}"} ·{" "}
                {"{{filialCode}}"}
              </p>
              <p className="mt-1">
                La variable de filial requiere una lista vinculada a unidades.
              </p>
            </div>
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
            <Button type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {template ? "Guardar versión" : "Crear plantilla"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
