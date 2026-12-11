import { CheckSquare, History } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import type { ChecklistRunSummary } from "../services/checklists-api"
import { formatChecklistDate } from "../lib/checklists-formatters"

export function RecentChecklistRunsSection({
  runs,
  onSelectRun,
}: {
  runs: ChecklistRunSummary[]
  onSelectRun: (runId: string) => void
}) {
  return (
    <Frame spacing="sm" stacked>
      <FrameHeader>
        <FrameTitle>Rondas recientes</FrameTitle>
        <FrameDescription>
          Historial de ejecuciones de los checklists.
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="grid gap-2">
        {runs.length ? (
          runs.slice(0, 12).map((item) => (
            <button
              key={item.run.id}
              type="button"
              className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              onClick={() => onSelectRun(item.run.id)}
            >
              <span className="flex min-w-0 items-center gap-3">
                <IconTile
                  size="sm"
                  variant={item.run.status === "completed" ? "soft" : "outline"}
                >
                  {item.run.status === "completed" ? (
                    <CheckSquare aria-hidden="true" />
                  ) : (
                    <History aria-hidden="true" />
                  )}
                </IconTile>
                <span className="grid min-w-0 gap-0.5">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="text-xs text-muted-foreground">
                    Versión {item.version} ·{" "}
                    {formatChecklistDate(item.run.startedAt)}
                  </span>
                </span>
              </span>
              <Badge
                variant={
                  item.run.status === "completed"
                    ? "success-light"
                    : "info-light"
                }
                radius="full"
              >
                {item.run.status === "completed" ? "Completada" : "En curso"}
              </Badge>
            </button>
          ))
        ) : (
          <div className="grid justify-items-center gap-3 py-8 text-center">
            <IconTile>
              <History aria-hidden="true" />
            </IconTile>
            <div className="grid gap-1">
              <h3 className="font-medium">Sin rondas recientes</h3>
              <p className="text-sm text-muted-foreground">
                Cuando inicies una ronda, su avance e historial aparecerán aquí.
              </p>
            </div>
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
