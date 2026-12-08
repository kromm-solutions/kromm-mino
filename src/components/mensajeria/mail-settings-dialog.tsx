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
import type { MailSettings } from "./mensajeria-api"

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

  useEffect(() => {
    if (open) {
      setError(null)
      setCheckStatus(null)
      setProvider(settings?.provider ?? "smtp")
    }
  }, [open, settings?.id, settings?.provider, settings?.updatedAt])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const selectedProvider = String(
      form.get("provider")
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
      encryption: isSmtp
        ? (String(form.get("encryption")) as MailInput["encryption"])
        : "starttls",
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
          ? "La conexión respondió correctamente. Esta comprobación no envía correo; las campañas confirmadas se despachan con el worker activo."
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
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,54rem)] sm:max-w-2xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
          <DialogTitle>Configuración de correo</DialogTitle>
          <DialogDescription>
            Define el remitente y la referencia del secreto que administra el
            servidor.
          </DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5 sm:p-6">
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
                    <SelectValue />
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
                    provider === "mailgun"
                      ? "mg.example.com"
                      : "smtp.example.com"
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
                      defaultValue={settings?.encryption ?? "starttls"}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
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
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">
                El despacho requiere el worker de mensajería
              </p>
              <p className="mt-1">
                Verificar la conexión no envía correo. Al confirmar una campaña,
                el worker activo la enviará a sus destinatarios con Postmark,
                SendGrid, Mailgun o el servidor SMTP configurado.
              </p>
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
          </div>
          <DialogFooter className="shrink-0">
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
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cerrar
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
