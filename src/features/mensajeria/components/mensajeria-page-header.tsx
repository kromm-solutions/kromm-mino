import { CircleAlert, Send, Settings2 } from "lucide-react"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { Button } from "@/components/ui/button"

export function MensajeriaPageHeader({
  condominiumName,
  canPrepareCampaign,
  onOpenSettings,
  onPrepareCampaign,
}: {
  condominiumName: string
  canPrepareCampaign: boolean
  onOpenSettings: () => void
  onPrepareCampaign: () => void
}) {
  return (
    <div className="grid gap-4">
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Mensajería</PageHeaderTitle>
          <PageHeaderDescription>
            Plantillas, destinatarios y seguimiento de campañas de{" "}
            {condominiumName}.
          </PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button variant="outline" onClick={onOpenSettings}>
            <Settings2 aria-hidden="true" />
            Correo
          </Button>
          <Button onClick={onPrepareCampaign} disabled={!canPrepareCampaign}>
            <Send aria-hidden="true" />
            Preparar campaña
          </Button>
        </PageHeaderActions>
      </PageHeader>

      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm"
      >
        <CircleAlert
          aria-hidden="true"
          className="size-4 shrink-0 text-warning-foreground"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-medium">Configura el servicio de correo</p>
          <p className="text-muted-foreground">
            Las campañas confirmadas se envían a sus destinatarios cuando el
            remitente y la conexión de envío están activos.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onOpenSettings}>
          <Settings2 aria-hidden="true" />
          Configurar
        </Button>
      </div>
    </div>
  )
}
