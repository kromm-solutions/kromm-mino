import { useMemo } from "react"
import {
  CircleAlert,
  LoaderCircle,
  Mail,
  RefreshCw,
  Search,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  campaignStatusLabels,
  formatMessageDate,
} from "./mensajeria-formatters"
import type { MessageCampaign } from "./mensajeria-api"

export function CampaignsSection({
  campaigns,
  loading,
  error,
  query,
  onQueryChange,
  onRefresh,
  onSelect,
}: {
  campaigns: MessageCampaign[]
  loading: boolean
  error: string | null
  query: string
  onQueryChange: (query: string) => void
  onRefresh: () => void
  onSelect: (campaign: MessageCampaign) => void
}) {
  const visibleCampaigns = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es")
    if (!normalized) return campaigns
    return campaigns.filter((campaign) =>
      [
        campaign.id,
        campaignStatusLabels[campaign.status],
        String(campaign.templateVersion),
      ]
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalized)
    )
  }, [campaigns, query])

  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
          <div className="grid gap-0.5">
            <FrameTitle>Campañas recientes</FrameTitle>
            <FrameDescription>
              {loading
                ? "Actualizando campañas…"
                : "Vista previa y estado de entrega de cada campaña."}
            </FrameDescription>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Buscar por estado o código"
                aria-label="Buscar campañas"
                className="pl-8"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Actualizar mensajería"
              disabled={loading}
              onClick={onRefresh}
            >
              <RefreshCw
                aria-hidden="true"
                className={loading ? "animate-spin" : undefined}
              />
            </Button>
          </div>
        </FrameHeader>
      </FramePanel>
      <FramePanel className="p-0">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-destructive"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {error}
          </div>
        )}
        {loading && campaigns.length === 0 ? (
          <p
            role="status"
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando campañas…
          </p>
        ) : visibleCampaigns.length === 0 ? (
          <div className="grid justify-items-start gap-2 p-5">
            <p className="text-sm font-medium">
              {query
                ? "No hay campañas que coincidan con la búsqueda."
                : "Todavía no hay campañas."}
            </p>
            <p className="text-sm text-muted-foreground">
              Las campañas registradas aparecerán aquí con su estado por
              destinatario.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {visibleCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                type="button"
                onClick={() => onSelect(campaign)}
                className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-muted/40 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <IconTile variant="soft" size="sm" aria-hidden="true">
                  <Mail />
                </IconTile>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate text-sm font-medium">
                    Plantilla v{campaign.templateVersion} ·{" "}
                    {campaign.recipientCount} destinatarios
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatMessageDate(campaign.createdAt)}
                    {campaign.retryOfCampaignId ? " · Reintento" : ""}
                  </span>
                </span>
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
              </button>
            ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
