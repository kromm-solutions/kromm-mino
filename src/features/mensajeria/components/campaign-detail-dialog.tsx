import { useCallback, useEffect, useRef, useState } from "react"
import { CircleAlert, LoaderCircle, Mail } from "lucide-react"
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
  getMessageCampaign,
  type CampaignRecipient,
  type MessageCampaign,
} from "../services/mensajeria-api"
import { formatMessageError } from "../lib/mensajeria-formatters"

const campaignStatusLabels: Record<MessageCampaign["status"], string> = {
  pending: "Pendiente",
  processing: "En proceso",
  partial: "Parcial",
  complete: "Completada",
  needs_reconciliation: "Requiere revisión",
  provider_unconfigured: "Proveedor sin configurar",
}

const recipientStatusLabels: Record<CampaignRecipient["status"], string> = {
  pending: "Pendiente",
  processing: "En proceso",
  accepted: "Aceptado",
  delivered: "Entregado",
  failed: "Fallido",
  needs_reconciliation: "Requiere revisión",
}

export function CampaignDetailDialog({
  open,
  onOpenChange,
  condominiumId,
  campaign,
  onRetry,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  campaign: MessageCampaign | null
  onRetry: (campaignId: string) => Promise<void>
}) {
  const [recipients, setRecipients] = useState<CampaignRecipient[]>([])
  const [loading, setLoading] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSequence = useRef(0)

  const refresh = useCallback(async () => {
    if (!campaign) return
    const requestId = ++requestSequence.current
    setLoading(true)
    setError(null)
    try {
      const detail = await getMessageCampaign(condominiumId, campaign.id)
      if (requestId === requestSequence.current) {
        setRecipients(detail.recipients)
      }
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudo cargar la campaña."
        )
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [campaign, condominiumId])

  useEffect(() => {
    if (!open || !campaign) {
      setRecipients([])
      return
    }
    void refresh()
    if (
      campaign.status !== "pending" &&
      campaign.status !== "processing" &&
      campaign.status !== "provider_unconfigured"
    ) {
      return
    }
    const interval = window.setInterval(() => void refresh(), 10_000)
    return () => {
      window.clearInterval(interval)
      requestSequence.current += 1
    }
  }, [campaign, open, refresh])

  async function retry() {
    if (!campaign) return
    setRetrying(true)
    setError(null)
    try {
      await onRetry(campaign.id)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron reintentar los destinatarios fallidos."
      )
    } finally {
      setRetrying(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>Campaña de correo</DialogTitle>
            {campaign && (
              <Badge
                variant={
                  campaign.status === "complete"
                    ? "success-light"
                    : campaign.status === "provider_unconfigured"
                      ? "warning-light"
                      : "secondary"
                }
                radius="full"
              >
                {campaignStatusLabels[campaign.status]}
              </Badge>
            )}
          </div>
          <DialogDescription>
            {campaign
              ? "Creada " +
                new Date(campaign.createdAt).toLocaleString("es-CR") +
                " · Plantilla v" +
                campaign.templateVersion +
                " · " +
                campaign.recipientCount +
                " destinatarios"
              : "Detalle de la campaña"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {campaign?.status === "provider_unconfigured" && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-muted-foreground">
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-warning-foreground"
              />
              <p>
                La campaña quedó registrada. Configura el servicio de correo del
                condominio para habilitar el envío.
              </p>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <span className="flex items-start gap-2">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4" />
                {error}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                disabled={loading}
              >
                Reintentar
              </Button>
            </div>
          )}
          {loading && recipients.length === 0 ? (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              Cargando destinatarios…
            </p>
          ) : recipients.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay destinatarios registrados.
            </p>
          ) : (
            <div className="divide-y rounded-xl border">
              {recipients.map((recipient) => (
                <article
                  key={recipient.id}
                  className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {recipient.recipientName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {recipient.email}
                      {recipient.filialCode
                        ? " · Unidad " + recipient.filialCode
                        : ""}
                    </p>
                    <p className="mt-2 text-sm font-medium">
                      {recipient.subject}
                    </p>
                    <p className="mt-1 line-clamp-3 text-xs whitespace-pre-wrap text-muted-foreground">
                      {recipient.body}
                    </p>
                    {recipient.errorCode && (
                      <p
                        className={
                          recipient.status === "needs_reconciliation"
                            ? "mt-1 text-xs text-warning-foreground"
                            : "mt-1 text-xs text-destructive"
                        }
                      >
                        {formatMessageError(recipient.errorCode)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        recipient.status === "delivered" ||
                        recipient.status === "accepted"
                          ? "success-light"
                          : recipient.status === "failed"
                            ? "destructive-light"
                            : "secondary"
                      }
                      radius="full"
                    >
                      {recipientStatusLabels[recipient.status]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Intentos {recipient.attemptCount}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cerrar
          </Button>
          <Button
            type="button"
            disabled={
              loading ||
              retrying ||
              !recipients.some((recipient) => recipient.status === "failed")
            }
            onClick={() => void retry()}
          >
            {retrying ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Mail aria-hidden="true" />
            )}
            {retrying ? "Preparando reintento…" : "Reintentar fallidos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
