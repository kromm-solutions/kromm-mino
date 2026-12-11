import { CalendarDays, Clock3, UsersRound } from "lucide-react"

export function ReservationsSummary({
  pendingCount,
  approvedCount,
  activeSpaceCount,
}: {
  pendingCount: number
  approvedCount: number
  activeSpaceCount: number
}) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Clock3 className="size-3.5" />
        {pendingCount} pendientes
      </span>
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5" />
        {approvedCount} aprobadas
      </span>
      <span className="inline-flex items-center gap-1.5">
        <UsersRound className="size-3.5" />
        {activeSpaceCount} espacios disponibles
      </span>
    </div>
  )
}
