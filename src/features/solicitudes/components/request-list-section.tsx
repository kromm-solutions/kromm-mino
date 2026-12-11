import {
  CircleAlert,
  ClipboardList,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react"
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
import { Input } from "@/components/ui/input"
import type {
  RequestCategory,
  RequestUnit,
  ServiceRequest,
} from "../services/solicitudes-api"
import {
  formatRequestDate,
  statusLabels,
  statusVariants,
  type RequestCounts,
  type StatusFilter,
} from "../types/solicitudes-model"

export function RequestListSection({
  requests,
  visibleRequests,
  categories,
  units,
  loading,
  error,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  counts,
  resident,
  activeCategoriesAvailable,
  onRefresh,
  onCreate,
  onSelectRequest,
  embedded = false,
}: {
  requests: ServiceRequest[]
  visibleRequests: ServiceRequest[]
  categories: RequestCategory[]
  units: RequestUnit[]
  loading: boolean
  error: string | null
  query: string
  onQueryChange: (query: string) => void
  filter: StatusFilter
  onFilterChange: (filter: StatusFilter) => void
  counts: RequestCounts
  resident: boolean
  activeCategoriesAvailable: boolean
  onRefresh: () => void
  onCreate: () => void
  onSelectRequest: (requestId: string) => void
  embedded?: boolean
}) {
  const totalLabel = requests.length === 1 ? "solicitud" : "solicitudes"
  const statusFilterPills = (
    <div
      className="flex flex-wrap items-center gap-1"
      aria-label="Filtrar solicitudes por estado"
    >
      {(["all", "new", "in_progress", "resolved", "closed"] as const).map(
        (status) => (
          <Button
            key={status}
            type="button"
            size="sm"
            variant={filter === status ? "secondary" : "ghost"}
            aria-pressed={filter === status}
            onClick={() => onFilterChange(status)}
          >
            {status === "all" ? "Todas" : statusLabels[status]}
            <span className="ml-1 text-xs text-muted-foreground tabular-nums">
              {counts[status]}
            </span>
          </Button>
        )
      )}
    </div>
  )

  const content = (
    <>
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
          {statusFilterPills}
          <span className="text-xs text-muted-foreground tabular-nums">
            {loading
              ? "Actualizando listado…"
              : `${visibleRequests.length} de ${requests.length} ${totalLabel}`}
          </span>
        </div>
      ) : (
        <div>
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
            <div className="grid gap-0.5">
              <FrameTitle>
                {resident ? "Mis solicitudes" : "Cola de solicitudes"}
              </FrameTitle>
              <FrameDescription>
                {loading
                  ? "Actualizando listado…"
                  : `${visibleRequests.length} de ${requests.length} ${totalLabel}`}
              </FrameDescription>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search
                  aria-hidden="true"
                  className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={query}
                  onChange={(event) => onQueryChange(event.currentTarget.value)}
                  placeholder="Buscar solicitudes"
                  aria-label="Buscar solicitudes"
                  className="pl-8"
                />
              </div>
            </div>
          </FrameHeader>
          <div className="mt-4">{statusFilterPills}</div>
        </div>
      )}
      <div className={embedded ? undefined : "rounded-lg border"}>
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-destructive"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {error}
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={onRefresh}
            >
              Reintentar
            </Button>
          </div>
        )}
        {loading && requests.length === 0 ? (
          <div
            role="status"
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando solicitudes…
          </div>
        ) : visibleRequests.length === 0 ? (
          <div className="grid justify-items-start gap-3 p-5">
            <p className="text-sm font-medium">
              {query || filter !== "all"
                ? "No hay solicitudes para este filtro."
                : "Todavía no hay solicitudes."}
            </p>
            <p className="text-sm text-muted-foreground">
              {query || filter !== "all"
                ? "Cambia el estado o la búsqueda para ver otros resultados."
                : "Registra un caso para iniciar el seguimiento."}
            </p>
            {requests.length === 0 && (
              <Button onClick={onCreate} disabled={!activeCategoriesAvailable}>
                <Plus aria-hidden="true" />
                Nueva solicitud
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y">
            {visibleRequests.map((item) => {
              const category = categories.find(
                (entry) => entry.id === item.categoryId
              )
              const unit = units.find((entry) => entry.id === item.unitId)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectRequest(item.id)}
                  className="flex w-full flex-wrap items-start gap-3 px-4 py-4 text-left transition-colors outline-none hover:bg-muted/40 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <IconTile
                    variant="soft"
                    size="sm"
                    className="mt-0.5"
                    aria-hidden="true"
                  >
                    <ClipboardList />
                  </IconTile>
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {item.title}
                      </span>
                      <Badge
                        variant={statusVariants[item.status]}
                        radius="full"
                      >
                        {statusLabels[item.status]}
                      </Badge>
                    </span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      {item.description}
                    </span>
                    <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{category?.name ?? "Categoría"}</span>
                      {unit && (
                        <span>
                          {unit.building} · {unit.number}
                        </span>
                      )}
                      <span>
                        Actualizada {formatRequestDate(item.updatedAt)}
                      </span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </>
  )

  if (embedded) return content

  return (
    <Frame spacing="sm">
      <FramePanel className="overflow-hidden p-0">{content}</FramePanel>
    </Frame>
  )
}

