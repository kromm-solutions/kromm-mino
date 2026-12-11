import { KpiStrip } from "@/components/app-shell/kpi-strip"

export function CommitteeSummary({
  total,
  active,
}: {
  total: number
  active: number
}) {
  return (
    <KpiStrip
      columns={2}
      ariaLabel="Resumen de comités"
      items={[
        {
          label: "Comités registrados",
          value: total,
          detail: "Total histórico del condominio",
        },
        {
          label: "Comités activos",
          value: active,
          detail: `${Math.max(0, total - active)} archivados`,
          tone: "success",
        },
      ]}
    />
  )
}
