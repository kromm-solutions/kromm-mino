import { CarFront, LoaderCircle, Users } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import type { ParkingDirectorySpace } from "./parking-api"

export function ParkingSpaceRow({
  space,
  canManage,
  pending,
  onAssign,
  onChangeStatus,
}: {
  space: ParkingDirectorySpace
  canManage: boolean
  pending: boolean
  onAssign: () => void
  onChangeStatus: () => void
}) {
  const assigned = space.filialId !== null
  const outOfService = space.status === "out_of_service"

  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <IconTile size="sm" variant="soft">
          <CarFront aria-hidden="true" />
        </IconTile>
        <div className="grid min-w-0 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{space.code}</span>
            <Badge
              radius="full"
              variant={
                outOfService
                  ? "destructive-light"
                  : assigned
                    ? "info-light"
                    : "success-light"
              }
            >
              {outOfService
                ? "Fuera de servicio"
                : assigned
                  ? "Asignado"
                  : "Disponible"}
            </Badge>
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {assigned
              ? `Filial ${space.filialBuilding} · ${space.filialNumber}`
              : "Sin filial asignada"}
          </span>
        </div>
      </div>
      {canManage && (
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button
            disabled={outOfService || pending}
            onClick={onAssign}
            size="sm"
            variant="outline"
          >
            <Users aria-hidden="true" />
            {assigned ? "Ver y cambiar" : "Asignar"}
          </Button>
          <Button
            disabled={pending}
            onClick={onChangeStatus}
            size="sm"
            variant={outOfService ? "secondary" : "ghost"}
          >
            {pending && (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            )}
            {outOfService ? "Reactivar" : "Desactivar"}
          </Button>
        </div>
      )}
    </li>
  )
}
