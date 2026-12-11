import { useEffect, useMemo, useState } from "react"
import { GripVertical } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { toast } from "@/components/ui/toast"
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
  type KanbanCommitMeta,
} from "@/components/reui/kanban"
import type {
  RequestCategory,
  RequestStatus,
  RequestUnit,
  ServiceRequest,
} from "../services/solicitudes-api"
import {
  formatRequestShortDate,
  statusLabels,
  statusVariants,
} from "../types/solicitudes-model"

const BOARD_STATUSES: RequestStatus[] = [
  "new",
  "in_progress",
  "resolved",
  "closed",
]

const ALLOWED_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  new: ["in_progress", "closed"],
  in_progress: ["new", "resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: ["in_progress"],
}

function groupRequestsByStatus(
  requests: ServiceRequest[]
): Record<string, ServiceRequest[]> {
  const grouped: Record<string, ServiceRequest[]> = {
    new: [],
    in_progress: [],
    resolved: [],
    closed: [],
  }
  for (const item of requests) {
    if (Object.hasOwn(grouped, item.status)) {
      grouped[item.status].push(item)
    }
  }
  return grouped
}

interface RequestKanbanSectionProps {
  requests: ServiceRequest[]
  categories: RequestCategory[]
  units: RequestUnit[]
  canManage: boolean
  onSelectRequest: (requestId: string) => void
  onMoveStatus: (requestId: string, nextStatus: RequestStatus) => Promise<void>
}

export function RequestKanbanSection({
  requests,
  categories,
  units,
  canManage,
  onSelectRequest,
  onMoveStatus,
}: RequestKanbanSectionProps) {
  const [columns, setColumns] = useState<Record<string, ServiceRequest[]>>(() =>
    groupRequestsByStatus(requests)
  )

  useEffect(() => {
    setColumns(groupRequestsByStatus(requests))
  }, [requests])

  const categoryMap = useMemo(
    () => new Map(categories.map((entry) => [entry.id, entry.name])),
    [categories]
  )
  const unitMap = useMemo(
    () =>
      new Map(
        units.map((entry) => [entry.id, `${entry.building} · ${entry.number}`])
      ),
    [units]
  )
  const requestMap = useMemo(
    () => new Map(requests.map((entry) => [entry.id, entry])),
    [requests]
  )

  async function handleCommit(
    nextColumns: Record<string, ServiceRequest[]>,
    meta: KanbanCommitMeta<ServiceRequest>
  ) {
    if (!canManage || meta.kind !== "item") {
      setColumns(meta.previousValue)
      return
    }
    if (meta.activeContainer === meta.overContainer) return
    const targetColumn = nextColumns[meta.overContainer] as
      ServiceRequest[] | undefined
    const movedItem = targetColumn?.[meta.overIndex]
    if (!movedItem) return

    const fromStatus = meta.activeContainer as RequestStatus
    const nextStatus = meta.overContainer as RequestStatus
    if (!ALLOWED_TRANSITIONS[fromStatus].includes(nextStatus)) {
      setColumns(meta.previousValue)
      const allowedNames = ALLOWED_TRANSITIONS[fromStatus]
        .map((status) => statusLabels[status])
        .join(" o ")
      toast.add({
        title: "Transición no permitida",
        description: `Desde ${statusLabels[fromStatus]} solo puedes pasar a ${allowedNames}.`,
        type: "info",
      })
      return
    }
    try {
      await onMoveStatus(movedItem.id, nextStatus)
    } catch {
      setColumns(meta.previousValue)
    }
  }

  return (
    <Kanban<ServiceRequest>
      value={columns}
      onValueChange={setColumns}
      onValueCommit={(nextColumns, meta) =>
        void handleCommit(nextColumns, meta)
      }
      getItemValue={(item) => item.id}
    >
      <KanbanBoard className="grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {BOARD_STATUSES.map((status) => {
          const items = columns[status] ?? []
          return (
            <KanbanColumn
              key={status}
              value={status}
              className="flex min-h-72 flex-col gap-2.5 rounded-xl border bg-muted/30 p-3"
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariants[status]} radius="full">
                    {statusLabels[status]}
                  </Badge>
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {items.length}
                </span>
              </div>

              <KanbanColumnContent value={status} className="min-h-48 gap-2">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-lg bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                    Sin solicitudes en {statusLabels[status].toLowerCase()}
                  </div>
                ) : (
                  items.map((item) => {
                    const categoryLabel =
                      categoryMap.get(item.categoryId) ?? "Categoría"
                    const unitLabel = item.unitId
                      ? unitMap.get(item.unitId)
                      : null

                    return (
                      <KanbanItem
                        key={item.id}
                        value={item.id}
                        disabled={!canManage}
                        className="rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-foreground/20"
                      >
                        <div className="flex items-start gap-2">
                          {canManage && (
                            <KanbanItemHandle className="mt-0.5 shrink-0 text-muted-foreground/70 hover:text-foreground">
                              <GripVertical
                                className="size-4"
                                aria-hidden="true"
                              />
                            </KanbanItemHandle>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectRequest(item.id)}
                            className="flex min-w-0 flex-1 flex-col gap-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="line-clamp-2 text-sm leading-snug font-medium text-foreground">
                              {item.title}
                            </span>
                            <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {item.description}
                            </span>
                            <span className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                              <span className="flex min-w-0 items-center gap-1.5 truncate">
                                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-medium text-foreground/85">
                                  {categoryLabel}
                                </span>
                                {unitLabel && (
                                  <span className="truncate">{unitLabel}</span>
                                )}
                              </span>
                              <span className="shrink-0 tabular-nums">
                                {formatRequestShortDate(item.updatedAt)}
                              </span>
                            </span>
                          </button>
                        </div>
                      </KanbanItem>
                    )
                  })
                )}
              </KanbanColumnContent>
            </KanbanColumn>
          )
        })}
      </KanbanBoard>

      <KanbanOverlay>
        {({ value }) => {
          const item = requestMap.get(String(value))
          if (!item) return null
          return (
            <div className="w-72 rounded-lg border bg-card p-3 shadow-lg">
              <p className="line-clamp-1 text-sm font-medium">{item.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {item.description}
              </p>
            </div>
          )
        }}
      </KanbanOverlay>
    </Kanban>
  )
}

