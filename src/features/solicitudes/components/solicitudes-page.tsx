import { useMemo, useState } from "react"
import {
  ClipboardList,
  Kanban as KanbanIcon,
  LayoutList,
  LoaderCircle,
  Plus,
} from "lucide-react"
import {
  createFilterQuery,
  Filters,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import {
  filterLabelsEs,
  filterOperatorLabelsEs,
  matchesFilterQuery,
} from "@/lib/reui-filters-es"
import { RequestDetailDialog } from "./request-detail-dialog"
import { RequestFormDialog } from "./request-form-dialog"
import { RequestKanbanSection } from "./request-kanban-section"
import { RequestListSection } from "./request-list-section"
import {
  updateRequest,
  type RequestStatus,
} from "@/components/solicitudes/solicitudes-api"
import { statusLabels } from "../lib/solicitudes-model"
import { useSolicitudesController } from "../hooks/use-solicitudes-controller"

export function SolicitudesPage() {
  const {
    activeCondominium,
    activeCondominiumId,
    condominiumsLoading,
    condominiumError,
    requests,
    categories,
    activeCategories,
    units,
    members,
    loading,
    saving,
    error,
    query,
    setQuery,
    filter,
    setFilter,
    formOpen,
    setFormOpen,
    selectedRequest,
    setSelectedRequestId,
    selectedUnit,
    counts,
    visibleRequests,
    resident,
    canManage,
    refresh,
    handleCreate,
  } = useSolicitudesController()

  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban")
  const [filterQuery, setFilterQuery] = useState<FilterQuery>(() =>
    createFilterQuery()
  )

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        id: "status",
        label: "Estado",
        type: "select",
        options: (["new", "in_progress", "resolved", "closed"] as const).map(
          (value) => ({
            value,
            label: statusLabels[value],
          })
        ),
      },
      {
        id: "categoryId",
        label: "Categoría",
        type: "select",
        options: categories.map((category) => ({
          value: category.id,
          label: category.name,
        })),
      },
      {
        id: "unitId",
        label: "Filial",
        type: "select",
        options: units.map((unit) => ({
          value: unit.id,
          label: `${unit.building} · ${unit.number}`,
        })),
      },
      {
        id: "title",
        label: "Título",
        type: "text",
        placeholder: "Buscar texto…",
      },
    ],
    [categories, units]
  )

  const filteredByRules = useMemo(
    () =>
      visibleRequests.filter((item) =>
        matchesFilterQuery(item, filterQuery, {
          status: (entry) => entry.status,
          categoryId: (entry) => entry.categoryId,
          unitId: (entry) => entry.unitId,
          title: (entry) => `${entry.title} ${entry.description}`,
        })
      ),
    [filterQuery, visibleRequests]
  )

  async function handleMoveStatus(
    requestId: string,
    nextStatus: RequestStatus
  ) {
    if (!activeCondominiumId) return
    try {
      await updateRequest(activeCondominiumId, requestId, {
        status: nextStatus,
      })
      toast.add({
        title: `Movida a ${statusLabels[nextStatus]}`,
        description: "El estado de la solicitud se actualizó.",
        type: "success",
      })
      await refresh()
    } catch (cause) {
      toast.add({
        title: "No se pudo mover la solicitud",
        description:
          cause instanceof Error
            ? cause.message
            : "Intenta de nuevo en unos momentos.",
        type: "error",
      })
      throw cause
    }
  }

  if (condominiumsLoading) {
    return (
      <div className="mx-auto grid min-h-64 w-full max-w-6xl place-items-center p-4 sm:p-6 lg:p-8">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Cargando tu espacio…
        </p>
      </div>
    )
  }

  if (!activeCondominiumId) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame>
          <FramePanel className="grid justify-items-start gap-4">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <ClipboardList />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Aún no hay un condominio seleccionado
              </h1>
              <p className="text-sm text-muted-foreground">
                {condominiumError ??
                  "Selecciona un condominio para revisar las solicitudes."}
              </p>
            </div>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  const openCount = counts.new + counts.in_progress
  const resolvedAndClosedCount = counts.resolved + counts.closed

  return (
    <>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <Frame spacing="sm">
          <FrameHeader className="flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <IconTile variant="elevated" size="lg" aria-hidden="true">
                <ClipboardList />
              </IconTile>
              <div className="min-w-0">
                <FrameTitle className="truncate text-base">
                  Solicitudes
                </FrameTitle>
                <FrameDescription className="flex flex-wrap items-center gap-x-1.5">
                  <span className="tabular-nums">{counts.all} solicitudes</span>
                  <span
                    aria-hidden="true"
                    className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
                  />
                  <span className="tabular-nums">{openCount} abiertas</span>
                  <span
                    aria-hidden="true"
                    className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
                  />
                  <span className="truncate">
                    {resident
                      ? "Seguimiento personal"
                      : activeCondominium?.name}
                  </span>
                </FrameDescription>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Modo de vista"
                className="inline-flex items-center rounded-lg border bg-muted/40 p-0.5"
              >
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "kanban" ? "secondary" : "ghost"}
                  aria-pressed={viewMode === "kanban"}
                  onClick={() => setViewMode("kanban")}
                >
                  <KanbanIcon aria-hidden="true" />
                  Tablero
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "list" ? "secondary" : "ghost"}
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                >
                  <LayoutList aria-hidden="true" />
                  Lista
                </Button>
              </div>
              <Button
                onClick={() => setFormOpen(true)}
                disabled={activeCategories.length === 0}
              >
                <Plus aria-hidden="true" />
                Nueva solicitud
              </Button>
            </div>
          </FrameHeader>

          <FramePanel className="overflow-hidden p-0">
            <div className="@container/kpis border-b">
              <dl className="grid grid-cols-2 gap-px bg-border @xl/kpis:grid-cols-4">
                <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                  <dt className="text-xs text-muted-foreground">Total</dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {counts.all}
                  </dd>
                  <dd className="truncate text-xs text-muted-foreground tabular-nums">
                    {filteredByRules.length} en vista
                  </dd>
                </div>
                <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                  <dt className="text-xs text-muted-foreground">Nuevas</dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {counts.new}
                  </dd>
                  <dd className="truncate text-xs text-blue-600 tabular-nums dark:text-blue-400">
                    Sin asignar o recientes
                  </dd>
                </div>
                <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                  <dt className="text-xs text-muted-foreground">En proceso</dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {counts.in_progress}
                  </dd>
                  <dd className="truncate text-xs text-amber-600 tabular-nums dark:text-amber-400">
                    En atención activa
                  </dd>
                </div>
                <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
                  <dt className="text-xs text-muted-foreground">
                    Resueltas y cerradas
                  </dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {resolvedAndClosedCount}
                  </dd>
                  <dd className="truncate text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                    {counts.resolved} resueltas · {counts.closed} cerradas
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
              <Filters
                fields={filterFields}
                query={filterQuery}
                onQueryChange={setFilterQuery}
                labels={filterLabelsEs}
                operatorLabels={filterOperatorLabelsEs}
                showClear
              />
            </div>

            {viewMode === "kanban" ? (
              <div className="p-4">
                {loading && requests.length === 0 ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 py-8 text-sm text-muted-foreground"
                  >
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Cargando tablero…
                  </div>
                ) : (
                  <RequestKanbanSection
                    requests={filteredByRules}
                    categories={categories}
                    units={units}
                    canManage={canManage}
                    onSelectRequest={setSelectedRequestId}
                    onMoveStatus={handleMoveStatus}
                  />
                )}
              </div>
            ) : (
              <RequestListSection
                requests={requests}
                visibleRequests={filteredByRules}
                categories={categories}
                units={units}
                loading={loading}
                error={error}
                query={query}
                onQueryChange={setQuery}
                filter={filter}
                onFilterChange={setFilter}
                counts={counts}
                resident={resident}
                activeCategoriesAvailable={activeCategories.length > 0}
                onRefresh={() => void refresh()}
                onCreate={() => setFormOpen(true)}
                onSelectRequest={setSelectedRequestId}
                embedded
              />
            )}
          </FramePanel>
        </Frame>
      </div>

      <RequestFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categories={categories}
        units={units}
        resident={resident}
        saving={saving}
        onSave={handleCreate}
      />
      <RequestDetailDialog
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequestId(null)
        }}
        condominiumId={activeCondominiumId}
        request={selectedRequest}
        category={
          categories.find(
            (entry) => entry.id === selectedRequest?.categoryId
          ) ?? null
        }
        unitLabel={
          selectedUnit
            ? `${selectedUnit.building} · ${selectedUnit.number}`
            : null
        }
        members={members}
        canManage={canManage}
        resident={resident}
        onSaved={refresh}
      />
    </>
  )
}
