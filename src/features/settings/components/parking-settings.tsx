import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Building2, CarFront, LoaderCircle, Plus, Users } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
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
import { ParkingAssignmentDialog } from "@/features/estacionamientos/components/parking-assignment-dialog"
import {
  listParkingBuildings,
  listParkingDirectory,
  listParkingUnits,
  type ParkingBuilding,
  type ParkingDirectorySpace,
  type ParkingUnit,
} from "@/features/estacionamientos/services/parking-api"
import { ParkingStructureDialog } from "@/features/estacionamientos/components/parking-structure-dialog"

export function ParkingSettings({ active }: { active: boolean }) {
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [buildings, setBuildings] = useState<ParkingBuilding[]>([])
  const [spaces, setSpaces] = useState<ParkingDirectorySpace[]>([])
  const [units, setUnits] = useState<ParkingUnit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [structureOpen, setStructureOpen] = useState(false)
  const [structureBuilding, setStructureBuilding] =
    useState<ParkingBuilding | null>(null)
  const [assignmentSpace, setAssignmentSpace] =
    useState<ParkingDirectorySpace | null>(null)
  const requestSequence = useRef(0)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"

  const refresh = useCallback(async () => {
    if (!activeCondominiumId) return
    const requestId = ++requestSequence.current
    setLoading(true)
    setError(null)
    try {
      const [nextBuildings, nextSpaces, nextUnits] = await Promise.all([
        listParkingBuildings(activeCondominiumId),
        listParkingDirectory(activeCondominiumId),
        listParkingUnits(activeCondominiumId),
      ])
      if (requestId !== requestSequence.current) return
      setBuildings(nextBuildings)
      setSpaces(nextSpaces)
      setUnits(nextUnits.filter((unit) => unit.status === "active"))
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los estacionamientos."
      )
      setBuildings([])
      setSpaces([])
      setUnits([])
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId])

  useEffect(() => {
    if (active && canManage) {
      void refresh()
      return
    }
    requestSequence.current += 1
    setBuildings([])
    setSpaces([])
    setUnits([])
    setLoading(false)
  }, [active, canManage, refresh])

  const spacesByBuilding = useMemo(() => {
    const grouped = new Map<string, ParkingDirectorySpace[]>()
    for (const space of spaces) {
      const group = grouped.get(space.buildingId) ?? []
      group.push(space)
      grouped.set(space.buildingId, group)
    }
    return grouped
  }, [spaces])

  if (!activeCondominiumId) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Selecciona un condominio para administrar estacionamientos.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  if (!canManage) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Solo propietarios y administradores pueden cambiar edificios y
            asignaciones de estacionamiento.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  const assignedCount = spaces.filter((space) => space.filialId !== null).length

  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
            <div className="grid gap-0.5">
              <FrameTitle>Estacionamientos</FrameTitle>
              <FrameDescription>
                Agrega edificios y espacios, y gestiona sus asignaciones por
                período.
              </FrameDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => {
                setStructureBuilding(null)
                setStructureOpen(true)
              }}
            >
              {loading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <Plus aria-hidden="true" />
              )}
              Agregar edificio
            </Button>
          </FrameHeader>
        </FramePanel>
        <FramePanel>
          {error ? (
            <div className="grid justify-items-start gap-3">
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
              >
                Reintentar
              </Button>
            </div>
          ) : loading ? (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              Cargando estacionamientos…
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span>
                {buildings.length}{" "}
                {buildings.length === 1 ? "edificio" : "edificios"}
              </span>
              <span>{spaces.length} espacios</span>
              <span>{assignedCount} asignados</span>
            </div>
          )}
        </FramePanel>
      </Frame>

      {!loading && !error && buildings.length === 0 ? (
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-start gap-2">
            <IconTile variant="frame" size="sm" aria-hidden="true">
              <Building2 />
            </IconTile>
            <p className="text-sm font-medium">Aún no hay edificios</p>
            <p className="text-sm text-muted-foreground">
              Agrega el primer edificio para comenzar a registrar espacios.
            </p>
          </FramePanel>
        </Frame>
      ) : (
        <div className="grid gap-3">
          {buildings.map((building) => {
            const buildingSpaces = spacesByBuilding.get(building.id) ?? []
            return (
              <Frame key={building.id} spacing="sm">
                <FramePanel>
                  <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
                    <div className="flex items-center gap-3">
                      <IconTile variant="soft" size="sm" aria-hidden="true">
                        <Building2 />
                      </IconTile>
                      <div className="grid gap-0.5">
                        <FrameTitle>{building.name}</FrameTitle>
                        <FrameDescription>
                          {buildingSpaces.length} espacios
                        </FrameDescription>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setStructureBuilding(building)
                        setStructureOpen(true)
                      }}
                    >
                      <Plus aria-hidden="true" />
                      Agregar espacio
                    </Button>
                  </FrameHeader>
                </FramePanel>
                <FramePanel className="p-0">
                  {buildingSpaces.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      Este edificio aún no tiene espacios.
                    </p>
                  ) : (
                    <ul className="divide-y">
                      {buildingSpaces.map((space) => {
                        const assigned = space.filialId !== null
                        const outOfService = space.status === "out_of_service"
                        return (
                          <li
                            key={space.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <IconTile
                                variant="outline"
                                size="sm"
                                aria-hidden="true"
                              >
                                <CarFront />
                              </IconTile>
                              <div className="grid min-w-0 gap-1">
                                <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                  {space.code}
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
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {assigned
                                    ? `${space.filialBuilding} · ${space.filialNumber}`
                                    : "Sin filial asignada"}
                                </span>
                              </div>
                            </div>
                            {!outOfService && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setAssignmentSpace(space)}
                                disabled={units.length === 0}
                              >
                                <Users aria-hidden="true" />
                                {assigned ? "Ver asignación" : "Asignar"}
                              </Button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </FramePanel>
              </Frame>
            )
          })}
        </div>
      )}

      <ParkingStructureDialog
        building={structureBuilding}
        condominiumId={activeCondominiumId}
        open={active && structureOpen}
        onOpenChange={setStructureOpen}
        onSaved={refresh}
      />
      {assignmentSpace && (
        <ParkingAssignmentDialog
          condominiumId={activeCondominiumId}
          space={assignmentSpace}
          units={units}
          open={active}
          onOpenChange={(open) => {
            if (!open) setAssignmentSpace(null)
          }}
          onSaved={refresh}
        />
      )}
    </div>
  )
}
