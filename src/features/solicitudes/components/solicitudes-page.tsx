import { useMemo, useState } from "react"
import {
  ClipboardList,
  Kanban as KanbanIcon,
  LayoutList,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react"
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
import {
  createFilterQuery,
  Filters,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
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
import { updateRequest, type RequestStatus } from "../services/solicitudes-api"
import { statusLabels } from "../types/solicitudes-model"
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
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!activeCondominiumId) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <ClipboardList />
            </IconTile>
            <EmptyTitle>Aún no hay un condominio seleccionado</EmptyTitle>
            <EmptyDescription>
              {condominiumError ??
                "Selecciona un condominio para revisar las solicitudes."}
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  const openCount = counts.new + counts.in_progress
  const resolvedAndClosedCount = counts.resolved + counts.closed
  const totalRequestsLabel = counts.all === 1 ? "solicitud" : "solicitudes"
  const openRequestsLabel = openCount === 1 ? "abierta" : "abiertas"
  const resolvedLabel = counts.resolved === 1 ? "resuelta" : "resueltas"
  const closedLabel = counts.closed === 1 ? "cerrada" : "cerradas"

  return (
    <>
      <PageLayout>
        <PageHeader>
          <PageHeaderContent>
            <PageHeaderTitle>Solicitudes</PageHeaderTitle>
            <PageHeaderDescription className="flex flex-wrap items-center gap-x-1.5">
              <span className="tabular-nums">
                {counts.all} {totalRequestsLabel}
              </span>
              <span
                aria-hidden="true"
                className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
              />
              <span className="tabular-nums">
                {openCount} {openRequestsLabel}
              </span>
              <span
                aria-hidden="true"
                className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
              />
              <span className="truncate">
                {resident ? "Seguimiento personal" : activeCondominium?.name}
              </span>
            </PageHeaderDescription>
          </PageHeaderContent>
          <PageHeaderActions>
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
          </PageHeaderActions>
        </PageHeader>

        <KpiStrip
          ariaLabel="Resumen de solicitudes"
          items={[
            {
              label: "Total",
              value: counts.all,
              detail: `${filteredByRules.length} en vista`,
            },
            {
              label: "Nuevas",
              value: counts.new,
              detail: "Sin asignar o recientes",
              tone: counts.new > 0 ? "info" : "default",
            },
            {
              label: "En proceso",
              value: counts.in_progress,
              detail: "En atención activa",
              tone: counts.in_progress > 0 ? "warning" : "default",
            },
            {
              label: "Resueltas y cerradas",
              value: resolvedAndClosedCount,
              detail: `${counts.resolved} ${resolvedLabel} · ${counts.closed} ${closedLabel}`,
              tone: resolvedAndClosedCount > 0 ? "success" : "default",
            },
          ]}
        />

        <Frame spacing="sm">
          <FramePanel className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Filters
                  fields={filterFields}
                  query={filterQuery}
                  onQueryChange={setFilterQuery}
                  labels={filterLabelsEs}
                  operatorLabels={filterOperatorLabelsEs}
                  showClear
                />
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <InputGroup className="min-w-0 flex-1 sm:w-56 sm:flex-none">
                  <InputGroupAddon align="inline-start">
                    <Search aria-hidden="true" className="size-3.5" />
                  </InputGroupAddon>
                  <InputGroupInput
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    placeholder="Buscar solicitudes"
                    aria-label="Buscar solicitudes"
                  />
                </InputGroup>
              </div>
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
      </PageLayout>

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

