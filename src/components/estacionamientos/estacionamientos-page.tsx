import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Building2,
  CarFront,
  CircleAlert,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { ParkingAssignmentDialog } from "./parking-assignment-dialog"
import { ParkingDirectory } from "./parking-directory"
import { ParkingSummaryCard } from "./parking-summary-card"
import {
  listParkingBuildings,
  listParkingDirectory,
  listParkingUnits,
  updateParkingSpaceStatus,
  type ParkingBuilding,
  type ParkingDirectorySpace,
  type ParkingUnit,
} from "./parking-api"
import { ParkingStructureDialog } from "./parking-structure-dialog"

export function EstacionamientosPage() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
  } = useCondominium()
  const [buildings, setBuildings] = useState<ParkingBuilding[]>([])
  const [spaces, setSpaces] = useState<ParkingDirectorySpace[]>([])
  const [units, setUnits] = useState<ParkingUnit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [structureDialogOpen, setStructureDialogOpen] = useState(false)
  const [structureDialogBuilding, setStructureDialogBuilding] =
    useState<ParkingBuilding | null>(null)
  const [assignmentSpace, setAssignmentSpace] =
    useState<ParkingDirectorySpace | null>(null)
  const [workingSpaceId, setWorkingSpaceId] = useState<string | null>(null)
  const requestSequence = useRef(0)

  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"
  const canViewDirectory = canManage || activeCondominium?.role === "security"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId || !canViewDirectory) {
      setBuildings([])
      setSpaces([])
      setUnits([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const [nextSpaces, nextBuildings, nextUnits] = await Promise.all([
        listParkingDirectory(activeCondominiumId),
        canManage
          ? listParkingBuildings(activeCondominiumId)
          : Promise.resolve([]),
        canManage ? listParkingUnits(activeCondominiumId) : Promise.resolve([]),
      ])
      if (requestId !== requestSequence.current) return
      setSpaces(nextSpaces)
      setBuildings(nextBuildings)
      setUnits(nextUnits.filter((unit) => unit.status === "active"))
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los estacionamientos."
      )
      setSpaces([])
      setBuildings([])
      setUnits([])
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage, canViewDirectory])

  useEffect(() => {
    void refresh()
  }, [activeCondominiumId, refresh])

  const counts = useMemo(
    () => ({
      total: spaces.length,
      assigned: spaces.filter((space) => space.filialId !== null).length,
      available: spaces.filter(
        (space) => space.filialId === null && space.status === "operational"
      ).length,
    }),
    [spaces]
  )

  async function changeStatus(space: ParkingDirectorySpace) {
    if (!activeCondominiumId) return
    const nextStatus =
      space.status === "operational" ? "out_of_service" : "operational"
    setWorkingSpaceId(space.id)
    setError(null)
    try {
      await updateParkingSpaceStatus(activeCondominiumId, space.id, nextStatus)
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el espacio."
      )
    } finally {
      setWorkingSpaceId(null)
    }
  }

  function startCreateBuilding() {
    setStructureDialogBuilding(null)
    setStructureDialogOpen(true)
  }

  function startCreateSpace(building: ParkingBuilding) {
    setStructureDialogBuilding(building)
    setStructureDialogOpen(true)
  }

  if (condominiumsLoading) {
    return (
      <div className="mx-auto flex min-h-48 w-full max-w-6xl items-center justify-center p-6 text-sm text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" />
        Cargando el espacio de trabajo…
      </div>
    )
  }

  if (!activeCondominiumId || !activeCondominium) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <Building2 aria-hidden="true" />
            </IconTile>
            <FrameTitle>Selecciona un condominio</FrameTitle>
            <FrameDescription>
              Elige un condominio para consultar sus estacionamientos.
            </FrameDescription>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  if (!canViewDirectory) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <ShieldCheck aria-hidden="true" />
            </IconTile>
            <FrameTitle>Acceso no disponible</FrameTitle>
            <FrameDescription>
              Tu perfil no tiene acceso al directorio de estacionamientos.
            </FrameDescription>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Estacionamientos
          </h1>
          <p className="text-sm text-muted-foreground">
            Espacios y asignaciones de {activeCondominium.name}.
          </p>
        </div>
        {canManage && (
          <Button onClick={startCreateBuilding}>
            <Plus aria-hidden="true" />
            Agregar edificio
          </Button>
        )}
      </header>

      {error && (
        <div
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section
        aria-label="Resumen de estacionamientos"
        className="grid gap-3 sm:grid-cols-3"
      >
        <ParkingSummaryCard
          label="Espacios registrados"
          value={counts.total}
          icon={<CarFront aria-hidden="true" />}
        />
        <ParkingSummaryCard
          label="Asignados"
          value={counts.assigned}
          icon={<Users aria-hidden="true" />}
        />
        <ParkingSummaryCard
          label="Disponibles"
          value={counts.available}
          icon={<ShieldCheck aria-hidden="true" />}
        />
      </section>

      <ParkingDirectory
        buildings={buildings}
        canManage={canManage}
        key={activeCondominiumId}
        loading={loading}
        onAddBuilding={startCreateBuilding}
        onAddSpace={startCreateSpace}
        onAssign={setAssignmentSpace}
        onChangeStatus={(space) => void changeStatus(space)}
        spaces={spaces}
        workingSpaceId={workingSpaceId}
      />

      {activeCondominiumId && (
        <>
          <ParkingStructureDialog
            building={structureDialogBuilding}
            condominiumId={activeCondominiumId}
            onOpenChange={setStructureDialogOpen}
            onSaved={refresh}
            open={structureDialogOpen}
          />
          {assignmentSpace && (
            <ParkingAssignmentDialog
              condominiumId={activeCondominiumId}
              onOpenChange={(open) => {
                if (!open) setAssignmentSpace(null)
              }}
              onSaved={refresh}
              open
              space={assignmentSpace}
              units={units}
            />
          )}
        </>
      )}
    </div>
  )
}
