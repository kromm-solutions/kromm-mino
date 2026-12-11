import type { ReactNode } from "react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function ChecklistSummaryTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <Frame spacing="xs">
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft" aria-hidden="true">
          {icon}
        </IconTile>
        <div className="grid min-w-0 gap-0.5">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className="truncate font-medium">{value}</span>
        </div>
      </FramePanel>
    </Frame>
  )
}
