import { KpiStrip } from "@/components/app-shell/kpi-strip"
import type { Filial } from "../services/filiales-api"

export function FilialSummary({ filiales }: { filiales: Filial[] }) {
  const activeCount = filiales.filter(
    (filial) => filial.status === "active"
  ).length
  const coefficientTotal = filiales.reduce(
    (total, filial) => total + (Number(filial.coefficient) || 0),
    0
  )

  return (
    <KpiStrip
      columns={3}
      ariaLabel="Resumen de filiales"
      items={[
        {
          label: "Filiales registradas",
          value: filiales.length,
          detail: "Unidades en catálogo",
        },
        {
          label: "Filiales activas",
          value: activeCount,
          detail: `${filiales.length - activeCount} inactivas`,
          tone: "success",
        },
        {
          label: "Coeficiente total",
          value: `${coefficientTotal.toLocaleString("es-CR", {
            maximumFractionDigits: 4,
          })}%`,
          detail: "Suma porcentual acumulada",
        },
      ]}
    />
  )
}
