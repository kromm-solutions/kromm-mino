import { KpiStrip } from "@/components/app-shell/kpi-strip"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import type {
  CondominiumMember,
  CondominiumSeatSummary,
} from "../services/miembros-api"

export function MemberSummary({
  members,
  seats,
}: {
  members: CondominiumMember[]
  seats?: CondominiumSeatSummary | null
}) {
  const ownerCount = members.filter((member) => member.role === "owner").length
  const staffCount = members.filter((member) =>
    ["manager", "finance", "security"].includes(member.role)
  ).length

  return (
    <KpiStrip
      ariaLabel="Resumen de miembros y asientos"
      items={[
        {
          label: "Miembros activos",
          value: members.length,
          detail: "En este condominio",
        },
        {
          label: "Propietarios",
          value: ownerCount,
          detail: "Titulares registrados",
        },
        {
          label: "Equipo de gestión",
          value: staffCount,
          detail: "Administración, finanzas y seguridad",
        },
        {
          label: `Asientos · ${seats?.planName ?? "Plan"}`,
          value: seats
            ? seats.seatLimit === null
              ? `${seats.usedSeats} / ∞`
              : `${seats.usedSeats} / ${seats.seatLimit}`
            : "—",
          tone: seats?.isAtLimit ? "warning" : "default",
          detail: seats ? (
            <SeatUsageBar
              className="pt-1"
              usedSeats={seats.usedSeats}
              seatLimit={seats.seatLimit}
              activeMembers={seats.activeMembers}
              activeInvitations={seats.activeInvitations}
            />
          ) : (
            "Calculando cupo del plan"
          ),
        },
      ]}
    />
  )
}
