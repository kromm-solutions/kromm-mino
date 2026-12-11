import { useEffect, useState, type FormEvent } from "react"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  createAnnouncement,
  updateAnnouncement,
  type Announcement,
  type AnnouncementInput,
} from "../services/comunicados-api"

function localDateTimeValue(value: string | null) {
  if (!value) return ""
  const date = new Date(value)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

export function AnnouncementFormDialog({
  condominiumId,
  announcement,
  open,
  onOpenChange,
  onSaved,
}: {
  condominiumId: string
  announcement: Announcement | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [status, setStatus] = useState<AnnouncementInput["status"]>("draft")
  const [publishedAt, setPublishedAt] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(announcement?.title ?? "")
    setBody(announcement?.body ?? "")
    setStatus(announcement?.status === "published" ? "published" : "draft")
    setPublishedAt(localDateTimeValue(announcement?.publishedAt ?? null))
    setExpiresAt(localDateTimeValue(announcement?.expiresAt ?? null))
    setError(null)
  }, [announcement, open])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const effectivePublication = publishedAt
      ? new Date(publishedAt)
      : new Date()
    const expiration = expiresAt ? new Date(expiresAt) : null
    if (
      expiration &&
      (!Number.isFinite(expiration.getTime()) ||
        (status === "published" && expiration <= effectivePublication))
    ) {
      setError("La fecha de vencimiento debe ser posterior a la publicación.")
      return
    }

    setSaving(true)
    setError(null)
    const input: AnnouncementInput = {
      title: title.trim(),
      body: body.trim(),
      status,
      publishedAt:
        status === "published" && publishedAt
          ? new Date(publishedAt).toISOString()
          : null,
      expiresAt: expiration ? expiration.toISOString() : null,
    }

    try {
      if (announcement) {
        await updateAnnouncement(condominiumId, announcement.id, input)
      } else {
        await createAnnouncement(condominiumId, input)
      }
      await onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar el comunicado."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(88vh,54rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {announcement ? "Editar comunicado" : "Nuevo comunicado"}
          </DialogTitle>
          <DialogDescription>
            Guarda un borrador o publícalo para los miembros del condominio.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-1.5 text-sm font-medium">
            Título
            <Input
              autoFocus
              maxLength={160}
              minLength={3}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Escribe un título claro"
              required
              value={title}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Mensaje
            <Textarea
              maxLength={10000}
              minLength={1}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Comparte los detalles con la comunidad"
              required
              rows={7}
              value={body}
            />
            <span className="text-xs font-normal text-muted-foreground">
              {body.length.toLocaleString("es")} / 10 000 caracteres
            </span>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Estado
            <Select
              onValueChange={(value) => {
                const nextStatus = value as AnnouncementInput["status"]
                setStatus(nextStatus)
                if (nextStatus === "draft") setPublishedAt("")
              }}
              value={status}
            >
              <SelectTrigger className="w-full" size="sm">
                <SelectValue>
                  {() => (status === "published" ? "Publicada" : "Borrador")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Borrador</SelectItem>
                <SelectItem value="published">Publicada</SelectItem>
              </SelectContent>
            </Select>
          </label>
          {status === "published" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Fecha de publicación
                <Input
                  onChange={(event) => setPublishedAt(event.target.value)}
                  type="datetime-local"
                  value={publishedAt}
                />
                <span className="text-xs font-normal text-muted-foreground">
                  Déjala vacía para publicar al guardar.
                </span>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Vence (opcional)
                <Input
                  min={publishedAt || undefined}
                  onChange={(event) => setExpiresAt(event.target.value)}
                  type="datetime-local"
                  value={expiresAt}
                />
              </label>
            </div>
          )}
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
            <Button
              disabled={saving || title.trim().length < 3 || !body.trim()}
              type="submit"
            >
              {saving && <LoaderCircle className="animate-spin" />}
              Guardar comunicado
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
