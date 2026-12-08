import { Clock3, Send, Users } from "lucide-react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function MensajeriaSummary({
  campaignCount,
  activeCampaignCount,
  residentCount,
}: {
  campaignCount: number
  activeCampaignCount: number
  residentCount: number
}) {
  return (
    <Frame className="grid grid-cols-1 gap-2 sm:grid-cols-3" spacing="sm">
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" size="sm" aria-hidden="true">
          <Send />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">Campañas</span>
          <span className="text-lg font-semibold tabular-nums">
            {campaignCount}
          </span>
        </div>
      </FramePanel>
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" size="sm" aria-hidden="true">
          <Clock3 />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Pendientes de entrega
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {activeCampaignCount}
          </span>
        </div>
      </FramePanel>
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" size="sm" aria-hidden="true">
          <Users />
        </IconTile>
        <div className="grid gap-0.5">
          <span className="text-xs text-muted-foreground">
            Residentes disponibles
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {residentCount}
          </span>
        </div>
      </FramePanel>
    </Frame>
  )
}
