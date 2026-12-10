import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  reservationStatusFilters,
  type ReservationStatusFilter,
} from "../types/reservations-model"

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
      <div
        role="group"
        className="flex flex-wrap items-center gap-1"
        aria-label="Filtrar reservas"
      >
        {reservationStatusFilters.map((filter) => (
          <Button
            key={filter.value}
            type="button"
            aria-pressed={status === filter.value}
            onClick={() => onStatusChange(filter.value)}
            size="sm"
            variant={status === filter.value ? "secondary" : "ghost"}
          >
            {filter.label}
            <span className="ml-1 text-xs text-muted-foreground tabular-nums">
              {counts[filter.value]}
            </span>
          </Button>
        ))}
      </div>
      <InputGroup className="w-full lg:w-44 xl:w-52">
        <InputGroupAddon align="inline-start">
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Buscar reservas"
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          placeholder="Buscar espacio o filial…"
          value={search}
        />
      </InputGroup>
    </div>
  )
}
