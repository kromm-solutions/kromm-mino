import { Archive, Users } from "lucide-react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function CommitteeSummary({
  total,
  active,
}: {
  total: number
  active: number
}) {
  return (
    <Frame className="grid grid-cols-1 gap-2 sm:grid-cols-2" spacing="sm">
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" size="sm" aria-hidden="true">
          <Users />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Comités registrados
          </span>
          <span className="text-lg font-semibold tabular-nums">{total}</span>
        </div>
      </FramePanel>
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" size="sm" aria-hidden="true">
          <Archive />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">Comités activos</span>
          <span className="text-lg font-semibold tabular-nums">{active}</span>
        </div>
      </FramePanel>
    </Frame>
  )
}
