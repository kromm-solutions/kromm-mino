import { useEffect, useState, type FormEvent } from "react"
import { CircleAlert, LoaderCircle, MailCheck, Save } from "lucide-react"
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
import type { MailSettings } from "../services/mensajeria-api"

type MailInput = {
  provider: NonNullable<MailSettings>["provider"]
  fromName: string
  fromEmail: string
  host?: string | null
  port?: number | null
  encryption: NonNullable<MailSettings>["encryption"]
  username?: string | null
  credentialReference?: string | null
}

const providerLabels: Record<MailInput["provider"], string> = {
  smtp: "SMTP",
  sendgrid: "SendGrid",
  mailgun: "Mailgun",
  postmark: "Postmark",
}

const encryptionLabels: Record<MailInput["encryption"], string> = {
  starttls: "STARTTLS",
  ssl: "SSL",
  none: "Sin cifrado",
}

export function MailSettingsDialog({
  open,
  onOpenChange,
  settings,
  saving,
  checking,
  onSave,
  onCheck,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: MailSettings
  saving: boolean
  checking: boolean
  onSave: (input: MailInput) => Promise<void>
  onCheck: () => Promise<{
    status: "unconfigured" | "connected" | "failed"
    errorCode?: string
  }>
}) {
  const [error, setError] = useState<string | null>(null)
  const [checkStatus, setCheckStatus] = useState<string | null>(null)
  const [provider, setProvider] = useState<MailInput["provider"]>(
    settings?.provider ?? "smtp"
  )
  const [encryption, setEncryption] = useState<MailInput["encryption"]>(
    settings?.encryption ?? "starttls"
  )

  useEffect(() => {
    if (open) {
      setError(null)
      setCheckStatus(null)
      setProvider(settings?.provider ?? "smtp")
      setEncryption(settings?.encryption ?? "starttls")
    }
  }, [
    open,
    settings?.encryption,
    settings?.id,
    settings?.provider,
    settings?.updatedAt,
  ])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const selectedProvider = String(
      form.get("provider") ?? provider
    ) as MailInput["provider"]
    const host = String(form.get("host") ?? "").trim()
    const portValue = String(form.get("port") ?? "").trim()
    const username = String(form.get("username") ?? "").trim()
    const credentialReference = String(
      form.get("credentialReference") ?? ""
    ).trim()
    const isSmtp = selectedProvider === "smtp"
    const input: MailInput = {
      provider: selectedProvider,
      fromName: String(form.get("fromName") ?? "").trim(),
      fromEmail: String(form.get("fromEmail") ?? "").trim(),
      host: isSmtp || selectedProvider === "mailgun" ? host || null : null,
      port: isSmtp && portValue ? Number(portValue) : null,
      encryption: isSmtp ? encryption : "starttls",
      username: isSmtp ? username || null : null,
      ...(credentialReference ? { credentialReference } : {}),
    }
    setError(null)
    setCheckStatus(null)
    try {
      await onSave(input)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar la configuración."
      )
    }
  }

  async function check() {
    setError(null)
    setCheckStatus(null)
    try {
      const result = await onCheck()
      setCheckStatus(
        result.status === "connected"
          ? "La conexión respondió correctamente. Esta comprobación no envía correos; los envíos reales ocurren al confirmar una campaña."
          : result.status === "failed"
            ? result.errorCode === "credential_missing"
              ? "El secreto indicado no está disponible en la configuración del servidor."
              : result.errorCode === "credentials_rejected"
                ? "El proveedor rechazó las credenciales configuradas."
                : result.errorCode === "mailgun_domain_invalid" ||
                    result.errorCode === "mailgun_domain_required"
                  ? "Indica un dominio válido de envío de Mailgun."
                  : "No se pudo verificar la conexión. Revisa el proveedor y sus credenciales."
            : "Completa la configuración del proveedor antes de verificarla."
      )
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo verificar la conexión."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Configuración de correo</DialogTitle>
          <DialogDescription>
            Define el remitente y la referencia del secreto que administra el
            servidor.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">
              Comprobación sin envío real
            </p>
            <p className="mt-1">
              Verificar la conexión solo valida el acceso del remitente y no
              envía correos de prueba. Los envíos se realizan únicamente al
              confirmar una campaña.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Proveedor
              <Select
                name="provider"
                value={provider}
                onValueChange={(value) =>
                  setProvider(value as MailInput["provider"])
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{() => providerLabels[provider]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="smtp">SMTP</SelectItem>
                  <SelectItem value="sendgrid">SendGrid</SelectItem>
                  <SelectItem value="mailgun">Mailgun</SelectItem>
                  <SelectItem value="postmark">Postmark</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre del remitente
              <Input
                name="fromName"
                required
                maxLength={120}
                defaultValue={settings?.fromName ?? ""}
                placeholder="Administración"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Correo del remitente
              <Input
                name="fromEmail"
                required
                type="email"
                maxLength={254}
                defaultValue={settings?.fromEmail ?? ""}
                placeholder="avisos@condominio.com"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              {provider === "mailgun" ? "Dominio de envío" : "Servidor SMTP"}
              <Input
                name="host"
                required={provider === "smtp" || provider === "mailgun"}
                maxLength={provider === "mailgun" ? 253 : 255}
                defaultValue={settings?.host ?? ""}
                placeholder={
                  provider === "mailgun" ? "mg.example.com" : "smtp.example.com"
                }
              />
            </label>
            {provider === "smtp" && (
              <>
                <label className="grid gap-1.5 text-sm font-medium">
                  Puerto SMTP
                  <Input
                    name="port"
                    type="number"
                    min={1}
                    max={65535}
                    defaultValue={settings?.port ?? ""}
                    placeholder="587"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Cifrado
                  <Select
                    name="encryption"
                    value={encryption}
                    onValueChange={(value) =>
                      setEncryption(value as MailInput["encryption"])
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {() => encryptionLabels[encryption]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="starttls">STARTTLS</SelectItem>
                      <SelectItem value="ssl">SSL</SelectItem>
                      <SelectItem value="none">Sin cifrado</SelectItem>
                    </SelectContent>
                  </Select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Usuario del proveedor
                  <Input
                    name="username"
                    maxLength={255}
                    defaultValue={settings?.username ?? ""}
                    placeholder="Usuario SMTP"
                  />
                </label>
              </>
            )}
            <label className="grid gap-1.5 text-sm font-medium">
              Referencia del secreto
              <Input
                name="credentialReference"
                maxLength={255}
                placeholder={
                  settings?.credentialConfigured
                    ? "Se conserva la referencia actual"
                    : "secretref://mensajeria/condominio"
                }
              />
            </label>
          </div>
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 text-sm text-destructive"
            >
              <CircleAlert aria-hidden="true" className="size-4" />
              {error}
            </p>
          )}
          {checkStatus && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <MailCheck aria-hidden="true" className="size-4" />
              {checkStatus}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => void check()}
              disabled={checking || saving}
            >
              {checking ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <MailCheck aria-hidden="true" />
              )}
              Verificar conexión
            </Button>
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
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
