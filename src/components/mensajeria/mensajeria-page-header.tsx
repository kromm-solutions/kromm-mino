import { CircleAlert, Mail, Send, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconTile } from "@/components/reui/icon-tile"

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
    <Card className="flex flex-col gap-4">
      <CardHeader className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex items-start gap-3 lg:col-span-8">
          <IconTile variant="frame" size="lg" aria-hidden="true">
            <Mail />
          </IconTile>
          <div className="grid gap-0.5">
            <CardTitle className="text-xl font-semibold tracking-tight">
              Mensajería
            </CardTitle>
            <CardDescription>
              Plantillas, destinatarios y seguimiento de campañas de{" "}
              {condominiumName}.
            </CardDescription>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 lg:col-span-4">
          <Button variant="outline" onClick={onOpenSettings}>
            <Settings2 aria-hidden="true" />
            Correo
          </Button>
          <Button onClick={onPrepareCampaign} disabled={!canPrepareCampaign}>
            <Send aria-hidden="true" />
            Preparar campaña
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning-foreground"
          />
          <div>
            <p className="font-medium">
              El despacho requiere el worker de mensajería
            </p>
            <p className="mt-1 text-muted-foreground">
              Las campañas confirmadas se envían a sus destinatarios cuando el
              worker de mensajería está activo y el proveedor está configurado.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={onOpenSettings}
          >
            Configurar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
