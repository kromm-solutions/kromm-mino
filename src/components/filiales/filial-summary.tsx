import { Building2, CheckCircle2, Users } from "lucide-react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import type { Filial } from "./filiales-api"

export function FilialSummary({ filiales }: { filiales: Filial[] }) {
  const activeCount = filiales.filter(
    (filial) => filial.status === "active"
  ).length
  const coefficientTotal = filiales.reduce(
    (total, filial) => total + (Number(filial.coefficient) || 0),
    0
  )

  return (
    <Frame className="grid grid-cols-1 gap-2 sm:grid-cols-3" spacing="sm">
      <FramePanel className="flex items-center gap-3">
        <IconTile
          variant="soft"
          size="sm"
          className="text-primary"
          aria-hidden="true"
        >
          <Building2 />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Filiales registradas
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {filiales.length}
          </span>
        </div>
      </FramePanel>
      <FramePanel className="flex items-center gap-3">
        <IconTile
          variant="soft"
          size="sm"
          className="text-emerald-700 dark:text-emerald-400"
          aria-hidden="true"
        >
          <CheckCircle2 />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Filiales activas
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {activeCount}
          </span>
        </div>
      </FramePanel>
      <FramePanel className="flex items-center gap-3">
        <IconTile
          variant="soft"
          size="sm"
          className="text-muted-foreground"
          aria-hidden="true"
        >
          <Users />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Coeficiente total
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {coefficientTotal.toLocaleString("es-CR", {
              maximumFractionDigits: 4,
            })}
            %
          </span>
        </div>
      </FramePanel>
    </Frame>
  )
}
