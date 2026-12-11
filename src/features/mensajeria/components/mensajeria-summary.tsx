import { KpiStrip } from "@/components/app-shell/kpi-strip"

export function MensajeriaSummary({
  campaignCount,
  activeCampaignCount,
  residentCount,
}: {
  campaignCount: number
  activeCampaignCount: number
  residentCount: number
}) {
  return (
    <KpiStrip
      columns={3}
      ariaLabel="Resumen de mensajería"
      items={[
        {
          label: "Campañas",
          value: campaignCount,
          detail: "Historial de envíos",
        },
        {
          label: "Pendientes de entrega",
          value: activeCampaignCount,
          detail:
            activeCampaignCount > 0
              ? "En cola activa"
              : "Sin envíos pendientes",
          tone: activeCampaignCount > 0 ? "warning" : "default",
        },
        {
          label: "Residentes disponibles",
          value: residentCount,
          detail: "Elegibles en listas",
          tone: "info",
        },
      ]}
    />
  )
}
