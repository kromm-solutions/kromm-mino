import { useMemo, useState } from "react"
import { Building2, CarFront, LoaderCircle, Plus, Search } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import type {
  ParkingBuilding,
  ParkingDirectorySpace,
} from "../services/parking-api"
import { ParkingSpaceRow } from "./parking-space-row"

type ParkingFilter = "all" | "assigned" | "available" | "out_of_service"

const filterLabels: Record<ParkingFilter, string> = {
  all: "Todos",
  assigned: "Asignados",
  available: "Disponibles",
  out_of_service: "Fuera de servicio",
}

function spaceMatchesFilter(
  space: ParkingDirectorySpace,
  filter: ParkingFilter
) {
  if (filter === "assigned") return space.filialId !== null
  if (filter === "available") {
    return space.filialId === null && space.status === "operational"
  }
  if (filter === "out_of_service") return space.status === "out_of_service"
  return true
}

export function ParkingDirectory({
  buildings,
  spaces,
  canManage,
  loading,
  onAddBuilding,
  onAddSpace,
  onAssign,
  onChangeStatus,
  workingSpaceId,
}: {
  buildings: ParkingBuilding[]
  spaces: ParkingDirectorySpace[]
  canManage: boolean
  loading: boolean
  onAddBuilding: () => void
  onAddSpace: (building: ParkingBuilding) => void
  onAssign: (space: ParkingDirectorySpace) => void
  onChangeStatus: (space: ParkingDirectorySpace) => void
  workingSpaceId: string | null
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<ParkingFilter>("all")

  const counts = useMemo(
    () => ({
      total: spaces.length,
      assigned: spaces.filter((space) => space.filialId !== null).length,
      available: spaces.filter(
        (space) => space.filialId === null && space.status === "operational"
      ).length,
      outOfService: spaces.filter((space) => space.status === "out_of_service")
        .length,
    }),
    [spaces]
  )

  const visibleSpaces = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    return spaces.filter((space) => {
      if (!spaceMatchesFilter(space, filter)) return false
      if (!normalizedQuery) return true
      return [
        space.building,
        space.code,
        space.filialBuilding,
        space.filialNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalizedQuery)
    })
  }, [filter, query, spaces])

  const filterCounts: Record<ParkingFilter, number> = {
    all: counts.total,
    assigned: counts.assigned,
    available: counts.available,
    out_of_service: counts.outOfService,
  }

  const visibleByBuilding = useMemo(() => {
    const grouped = new Map<string, ParkingDirectorySpace[]>()
    for (const space of visibleSpaces) {
      const current = grouped.get(space.buildingId) ?? []
      current.push(space)
      grouped.set(space.buildingId, current)
    }
    return grouped
  }, [visibleSpaces])

  const displayBuildings = useMemo(() => {
    if (canManage) return buildings
    const unique = new Map<string, ParkingBuilding>()
    for (const space of spaces) {
      unique.set(space.buildingId, {
        id: space.buildingId,
        name: space.building,
      })
    }
    return [...unique.values()]
  }, [buildings, canManage, spaces])

  return (
    <Frame spacing="sm">
      <FrameHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-1">
          <FrameTitle>Directorio de espacios</FrameTitle>
          <FrameDescription>
            {counts.total} {counts.total === 1 ? "espacio" : "espacios"} ·{" "}
            {counts.outOfService} fuera de servicio
          </FrameDescription>
        </div>
        <InputGroup className="w-full sm:max-w-xs">
          <InputGroupAddon align="inline-start">
            <Search aria-hidden="true" className="size-3.5" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Buscar edificio, espacio o filial"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar edificio, espacio o filial"
            type="search"
            value={query}
          />
        </InputGroup>
      </FrameHeader>
      <FramePanel className="grid gap-4">
        <div
          aria-label="Filtrar espacios"
          className="flex flex-wrap items-center gap-1"
          role="group"
        >
          {(Object.keys(filterLabels) as ParkingFilter[]).map((key) => (
            <Button
              aria-pressed={filter === key}
              key={key}
              onClick={() => setFilter(key)}
              size="sm"
              variant={filter === key ? "secondary" : "ghost"}
            >
              {filterLabels[key]}
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {filterCounts[key]}
              </span>
            </Button>
          ))}
        </div>

        {loading ? (
          <div className="flex min-h-28 items-center justify-center text-sm text-muted-foreground">
            <LoaderCircle
              aria-hidden="true"
              className="mr-2 size-4 animate-spin"
            />
            Cargando espacios…
          </div>
        ) : buildings.length === 0 && spaces.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-lg border border-dashed p-8 text-center">
            <IconTile>
              <CarFront aria-hidden="true" />
            </IconTile>
            <div className="grid gap-1">
              <p className="font-medium">Aún no hay espacios registrados</p>
              <p className="text-sm text-muted-foreground">
                {canManage
                  ? "Crea un edificio y agrega los espacios que administra el condominio."
                  : "Cuando administración registre edificios y espacios, aparecerán aquí."}
              </p>
            </div>
            {canManage && (
              <Button onClick={onAddBuilding} size="sm">
                <Plus aria-hidden="true" />
                Agregar edificio
              </Button>
            )}
          </div>
        ) : spaces.length === 0 ? (
          <div className="grid gap-3">
            {buildings.map((building) => (
              <section
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                key={building.id}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Building2
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {building.name}
                </div>
                {canManage && (
                  <Button
                    onClick={() => onAddSpace(building)}
                    size="sm"
                    variant="outline"
                  >
                    <Plus aria-hidden="true" />
                    Agregar espacio
                  </Button>
                )}
              </section>
            ))}
          </div>
        ) : visibleSpaces.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No hay espacios que coincidan con esta búsqueda y filtro.
          </p>
        ) : (
          <div className="grid gap-3">
            {displayBuildings
              .filter(
                (building) =>
                  visibleByBuilding.has(building.id) ||
                  (canManage && !query.trim() && filter === "all")
              )
              .map((building) => (
                <section
                  aria-labelledby={`parking-building-${building.id}`}
                  className="grid gap-2"
                  key={building.id}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className="flex min-w-0 items-center gap-2 text-sm font-medium"
                      id={`parking-building-${building.id}`}
                    >
                      <Building2
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <span className="truncate">{building.name}</span>
                      <Badge radius="full" variant="outline">
                        {visibleByBuilding.get(building.id)?.length ?? 0}
                      </Badge>
                    </h3>
                    {canManage && (
                      <Button
                        onClick={() => onAddSpace(building)}
                        size="sm"
                        variant="outline"
                      >
                        <Plus aria-hidden="true" />
                        <span className="hidden sm:inline">
                          Agregar espacio
                        </span>
                        <span className="sm:hidden">Agregar</span>
                      </Button>
                    )}
                  </div>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleByBuilding.get(building.id)?.map((space) => (
                      <ParkingSpaceRow
                        canManage={canManage}
                        key={space.id}
                        onAssign={() => onAssign(space)}
                        onChangeStatus={() => onChangeStatus(space)}
                        pending={workingSpaceId === space.id}
                        space={space}
                      />
                    ))}
                    {!visibleByBuilding.has(building.id) && (
                      <li className="col-span-full rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                        Este edificio aún no tiene espacios.
                      </li>
                    )}
                  </ul>
                </section>
              ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
