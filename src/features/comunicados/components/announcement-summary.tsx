import { KpiStrip } from "@/components/app-shell/kpi-strip"
import type { AnnouncementCounts } from "../types/comunicados-model"

export function AnnouncementSummary({
  counts,
}: {
  counts: AnnouncementCounts
}) {
  return (
    <KpiStrip
      columns={3}
      ariaLabel="Resumen de comunicados"
      items={[
        {
          label: "Publicados",
          value: counts.published,
          detail: "Visibles actualmente",
          tone: "success",
        },
        {
          label: "Programados",
          value: counts.scheduled,
          detail: "Pendientes de publicación",
          tone: counts.scheduled > 0 ? "info" : "default",
        },
        {
          label: "Borradores",
          value: counts.draft,
          detail: `${counts.archived} archivados`,
        },
      ]}
    />
  )
}
