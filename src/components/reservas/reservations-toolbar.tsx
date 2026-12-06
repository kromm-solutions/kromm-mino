import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  reservationStatusFilters,
  type ReservationStatusFilter,
} from "./reservations-model"

export function ReservationsToolbar({
  status,
  counts,
  search,
  onStatusChange,
  onSearchChange,
}: {
  status: ReservationStatusFilter
  counts: Record<ReservationStatusFilter, number>
  search: string
  onStatusChange: (status: ReservationStatusFilter) => void
  onSearchChange: (search: string) => void
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1" aria-label="Filtrar reservas">
        {reservationStatusFilters.map((filter) => (
          <Button
            key={filter.value}
            aria-pressed={status === filter.value}
            onClick={() => onStatusChange(filter.value)}
            size="sm"
            variant={status === filter.value ? "secondary" : "ghost"}
          >
            {filter.label}
            <span className="ml-1 text-xs text-muted-foreground">
              {counts[filter.value]}
            </span>
          </Button>
        ))}
      </div>
      <Input
        aria-label="Buscar reservas"
        className="w-full lg:max-w-xs"
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Buscar por espacio, filial o nota"
        value={search}
      />
    </div>
  )
}
