import { Building2, LoaderCircle, Plus, Power } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import type { ReservableSpace } from "../services/reservas-api"

export function ReservableSpacesSection({
  spaces,
  error,
  togglingSpaceId,
  onToggle,
  onCreate,
}: {
  spaces: ReservableSpace[]
  error: string | null
  togglingSpaceId: string | null
  onToggle: (space: ReservableSpace) => void
  onCreate: () => void
}) {
  return (
    <div className="grid min-w-0 gap-3">
      {spaces.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <IconTile
            aria-hidden="true"
            className="text-muted-foreground"
            variant="soft"
          >
            <Building2 />
          </IconTile>
          <p className="text-sm font-medium">
            Aún no hay espacios configurados
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Crea un espacio y define sus horarios y reglas para habilitar las
            reservas.
          </p>
        </div>
      ) : (
        <div className="min-w-0 divide-y overflow-hidden rounded-lg border">
          {spaces.map((space) => (
            <div
              key={space.id}
              className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 transition-colors hover:bg-muted/30"
            >
              <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                <IconTile aria-hidden="true" size="sm" variant="outline">
                  <Building2 />
                </IconTile>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{space.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {space.description || "Sin descripción"}
                  </p>
                </div>
                <Badge
                  className="shrink-0"
                  radius="full"
                  size="sm"
                  variant={space.isActive ? "success-light" : "outline"}
                >
                  {space.isActive ? "Disponible" : "Inactivo"}
                </Badge>
              </div>
              <Button
                aria-label={`${space.isActive ? "Desactivar" : "Activar"} ${space.name}`}
                disabled={togglingSpaceId !== null}
                onClick={() => onToggle(space)}
                size="sm"
                className="shrink-0"
                variant="outline"
              >
                {togglingSpaceId === space.id ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Power />
                )}
                <span className="hidden sm:inline">
                  {space.isActive ? "Desactivar" : "Activar"}
                </span>
              </Button>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button onClick={onCreate}>
          <Plus aria-hidden="true" />
          Nuevo espacio
        </Button>
      </div>
    </div>
  )
}
