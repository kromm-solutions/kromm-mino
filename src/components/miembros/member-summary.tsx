import { ShieldCheck, UserRound, Users } from "lucide-react"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import type { CondominiumMember, CondominiumSeatSummary } from "./miembros-api"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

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
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <Users />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Miembros activos
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {members.length}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <UserRound />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Propietarios
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {ownerCount}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <UserRound />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Equipo de gestión
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {staffCount}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile
            size="sm"
            variant={seats?.isAtLimit ? "soft" : "outline"}
            className={
              seats?.isAtLimit
                ? "text-amber-600 dark:text-amber-400"
                : undefined
            }
            aria-hidden="true"
          >
            <ShieldCheck />
          </IconTile>
          <div className="grid min-w-0 flex-1 gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Asientos · {seats?.planName ?? "Plan"}
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {seats
                ? seats.seatLimit === null
                  ? `${seats.usedSeats} / ∞`
                  : `${seats.usedSeats} / ${seats.seatLimit}`
                : "—"}
            </span>
            {seats && (
              <SeatUsageBar
                usedSeats={seats.usedSeats}
                seatLimit={seats.seatLimit}
                activeMembers={seats.activeMembers}
                activeInvitations={seats.activeInvitations}
              />
            )}
          </div>
        </FramePanel>
      </Frame>
    </div>
  )
}
