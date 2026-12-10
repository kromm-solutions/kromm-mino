import { KpiStrip } from "@/components/app-shell/kpi-strip"
import type { PlatformOverview } from "../services/plataforma-api"

export function PlatformSummary({ overview }: { overview: PlatformOverview }) {
  const totalUsedSeats = overview.condominiums.reduce(
    (sum, condo) => sum + condo.usedSeats,
    0
  )
  const atLimitCount = overview.condominiums.filter(
    (condo) => condo.seatLimit !== null && condo.usedSeats >= condo.seatLimit
  ).length
  const adminCount = overview.users.filter(
    (entry) => entry.isPlatformAdmin
  ).length
  return (
    <KpiStrip
      columns={4}
      ariaLabel="Resumen de plataforma"
      items={[
        {
          label: "Condominios",
          value: overview.condominiums.length,
          detail: `${overview.plans.length} planes activos`,
        },
        {
          label: "Cuentas registradas",
          value: overview.users.length,
          detail: `${adminCount} ${adminCount === 1 ? "admin de plataforma" : "admins de plataforma"}`,
        },
        {
          label: "Asientos ocupados",
          value: totalUsedSeats,
          detail: "Entre todos los condominios",
          tone: "info",
        },
        {
          label: "En el límite",
          value: atLimitCount,
          detail:
            atLimitCount > 0
              ? "Requieren ampliar asientos"
              : "Capacidad holgada",
          tone: atLimitCount > 0 ? "warning" : "success",
        },
      ]}
    />
  )
}
