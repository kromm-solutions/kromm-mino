import { useEffect, useState } from "react"
import { AlertTriangle, Eye, LoaderCircle, Mail } from "lucide-react"
import { Badge } from "@/components/reui/badge"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  MailingList,
  MessagePreview,
  MessageTemplate,
} from "../services/mensajeria-api"

function issueLabel(code: MessagePreview["issues"][number]["code"]) {
  const labels: Record<MessagePreview["issues"][number]["code"], string> = {
    no_recipients: "La lista no tiene destinatarios activos.",
    missing_value:
      "A una o más personas les falta un dato requerido por la plantilla.",
    invalid_resolution:
      "La selección de destinatarios cambió y requiere revisión.",
    inactive_member: "Algunas personas ya no son miembros activos.",
  }
  return labels[code]
}

export function MessageComposerDialog({
  open,
  onOpenChange,
  templates,
  lists,
  saving,
  onPreview,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  templates: MessageTemplate[]
  lists: MailingList[]
  saving: boolean
  onPreview: (
    templateVersionId: string,
    listVersionId: string
  ) => Promise<MessagePreview>
  onConfirm: (previewId: string) => Promise<void>
}) {
  const activeTemplates = templates.filter(
    (template) => template.status === "active"
  )
  const activeLists = lists.filter((list) => list.status === "active")
  const [templateId, setTemplateId] = useState("")
  const [listId, setListId] = useState("")
  const [preview, setPreview] = useState<MessagePreview | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTemplateId(activeTemplates[0]?.id ?? "")
    setListId(activeLists[0]?.id ?? "")
    setPreview(null)
    setError(null)
  }, [lists, open, templates])

  async function createPreview() {
    if (!templateId || !listId) return
    setError(null)
    setPreview(null)
    try {
      setPreview(await onPreview(templateId, listId))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo preparar la vista previa."
      )
    }
  }

  async function registerCampaign() {
    if (!preview?.id || !preview.canConfirm) return
    setError(null)
    try {
      await onConfirm(preview.id)
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo registrar la campaña."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Preparar campaña</DialogTitle>
          <DialogDescription>
            Elige una plantilla y una lista. Revisa el contenido y la cantidad
            de destinatarios antes de registrarla.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Plantilla
              <Select
                value={templateId || null}
                onValueChange={(value) => {
                  setTemplateId(String(value ?? ""))
                  setPreview(null)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona una plantilla">
                    {(value: string | null) => {
                      if (!value) return "Selecciona una plantilla"
                      const template = activeTemplates.find(
                        (entry) => entry.id === value
                      )
                      return template
                        ? `${template.name} · v${template.version}`
                        : value
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeTemplates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name} · v{template.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Lista de destinatarios
              <Select
                value={listId || null}
                onValueChange={(value) => {
                  setListId(String(value ?? ""))
                  setPreview(null)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona una lista">
                    {(value: string | null) => {
                      if (!value) return "Selecciona una lista"
                      const list = activeLists.find(
                        (entry) => entry.id === value
                      )
                      return list ? `${list.name} · v${list.version}` : value
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeLists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.name} · v{list.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={() => void createPreview()}
              disabled={saving || !templateId || !listId}
            >
              <Eye aria-hidden="true" />
              Generar vista previa
            </Button>
            {preview && (
              <span className="text-sm text-muted-foreground">
                {preview.recipientCount} destinatarios ·{" "}
                {preview.duplicateCount} duplicados omitidos
              </span>
            )}
          </div>
          {preview && (
            <section
              className="grid gap-4 rounded-xl border p-4"
              aria-label="Vista previa de la campaña"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Vista previa</h3>
                <Badge
                  variant={
                    preview.canConfirm ? "success-light" : "warning-light"
                  }
                  radius="full"
                >
                  {preview.canConfirm
                    ? "Lista para registrar"
                    : "Requiere atención"}
                </Badge>
              </div>
              {preview.issues.length > 0 && (
                <ul className="grid gap-2 text-sm text-destructive">
                  {preview.issues.map((issue, index) => (
                    <li
                      key={issue.code + index}
                      className="flex items-start gap-2"
                    >
                      <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0"
                      />
                      <span>
                        {issueLabel(issue.code)}
                        {issue.email ? " · " + issue.email : ""}
                        {issue.variables?.length
                          ? " · " + issue.variables.join(", ")
                          : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {preview.conflicts.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">
                  <p className="font-medium">
                    Hay correos duplicados con datos de unidad distintos.
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Ajusta la lista para que cada correo tenga una sola unidad
                    asociada y vuelve a generar la vista previa.
                  </p>
                </div>
              )}
              {preview.samples.map((sample, index) => (
                <article
                  key={sample.email + index}
                  className="grid gap-2 rounded-lg bg-muted/40 p-3"
                >
                  <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                    <span>
                      {sample.recipientName} · {sample.email}
                    </span>
                    {sample.filialCode && (
                      <span>Unidad {sample.filialCode}</span>
                    )}
                  </div>
                  <p className="text-sm font-medium">{sample.subject}</p>
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {sample.body}
                  </p>
                </article>
              ))}
              {preview.canConfirm && (
                <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">
                    El envío de correo aún no está configurado
                  </p>
                  <p className="mt-1">
                    Registrar la campaña conservará la vista previa para
                    seguimiento y no enviará correos todavía.
                  </p>
                </div>
              )}
            </section>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cerrar
          </Button>
          <Button
            type="button"
            onClick={() => void registerCampaign()}
            disabled={saving || !preview?.canConfirm || !preview.id}
          >
            {saving ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Mail aria-hidden="true" />
            )}
            {saving ? "Registrando…" : "Registrar campaña"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
