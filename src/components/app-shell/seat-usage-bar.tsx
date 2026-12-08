import { cn } from "cn"

export function SeatUsageBar({
  usedSeats,
  seatLimit,
  activeMembers,
  activeInvitations,
  className,
  showBreakdown = true,
}: {
  usedSeats: number
  seatLimit: number | null
  activeMembers?: number
  activeInvitations?: number
  className?: string
  showBreakdown?: boolean
}) {
  const ratio =
    seatLimit && seatLimit > 0 ? Math.min(1, usedSeats / seatLimit) : 0
  const percentage = Math.round(ratio * 100)
  const isAtLimit = seatLimit !== null && usedSeats >= seatLimit
  const isNearLimit = seatLimit !== null && !isAtLimit && ratio >= 0.8

  return (
    <div className={cn("grid gap-1.5", className)}>
      {seatLimit !== null && (
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={usedSeats}
          aria-valuemin={0}
          aria-valuemax={seatLimit}
          aria-label="Uso de asientos"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              isAtLimit
                ? "bg-destructive"
                : isNearLimit
                  ? "bg-amber-500"
                  : "bg-primary"
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}

      {showBreakdown &&
        (activeMembers !== undefined || activeInvitations !== undefined) && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {activeMembers ?? 0} {activeMembers === 1 ? "miembro" : "miembros"}{" "}
            · {activeInvitations ?? 0}{" "}
            {activeInvitations === 1
              ? "invitación activa"
              : "invitaciones activas"}
            {seatLimit !== null
              ? ` · ${Math.max(0, seatLimit - usedSeats)} ${
                  seatLimit - usedSeats === 1 ? "disponible" : "disponibles"
                }`
              : " · sin límite"}
          </p>
        )}
    </div>
  )
}
