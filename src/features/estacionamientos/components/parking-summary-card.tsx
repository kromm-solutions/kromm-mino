import type { ReactNode } from "react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function ParkingSummaryCard({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon: ReactNode
}) {
  return (
    <Frame spacing="xs">
      <FramePanel className="flex items-center gap-3">
        <IconTile>{icon}</IconTile>
        <div className="grid gap-0.5">
          <p className="text-xl font-semibold tabular-nums">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </FramePanel>
    </Frame>
  )
}
