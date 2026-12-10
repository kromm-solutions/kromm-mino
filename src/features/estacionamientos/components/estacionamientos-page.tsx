import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Building2, Plus, ShieldCheck } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { KpiStrip } from "@/components/app-shell/kpi-strip"
import { PageEmpty } from "@/components/app-shell/page-empty"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { ParkingAssignmentDialog } from "./parking-assignment-dialog"
import { ParkingDirectory } from "./parking-directory"
import {
  listParkingBuildings,
  listParkingDirectory,
  listParkingUnits,
  updateParkingSpaceStatus,
  type ParkingBuilding,
  type ParkingDirectorySpace,
  type ParkingUnit,
} from "../services/parking-api"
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
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!activeCondominiumId || !activeCondominium) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Building2 />
            </IconTile>
            <EmptyTitle>Selecciona un condominio</EmptyTitle>
            <EmptyDescription>
              Elige un condominio para consultar sus estacionamientos.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  if (!canViewDirectory) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <ShieldCheck />
            </IconTile>
            <EmptyTitle>Acceso no disponible</EmptyTitle>
            <EmptyDescription>
              Tu perfil no tiene acceso al directorio de estacionamientos.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  const buildingCountLabel = buildings.length === 1 ? "edificio" : "edificios"

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Estacionamientos</PageHeaderTitle>
          <PageHeaderDescription>
            Espacios y asignaciones de {activeCondominium.name}.
          </PageHeaderDescription>
        </PageHeaderContent>
        {canManage && (
          <PageHeaderActions>
            <Button onClick={startCreateBuilding}>
              <Plus aria-hidden="true" />
              Agregar edificio
            </Button>
          </PageHeaderActions>
        )}
      </PageHeader>

      {error && <PageNotice role="alert">{error}</PageNotice>}

      <KpiStrip
        columns={3}
        ariaLabel="Resumen de estacionamientos"
        items={[
          {
            label: "Espacios registrados",
            value: counts.total,
            detail: `${buildings.length} ${buildingCountLabel}`,
          },
          {
            label: "Asignados",
            value: counts.assigned,
            detail: "Con filial vinculada",
            tone: "info",
          },
          {
            label: "Disponibles",
            value: counts.available,
            detail: "Operativos sin asignar",
            tone: "success",
          },
        ]}
      />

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
    </PageLayout>
  )
}
