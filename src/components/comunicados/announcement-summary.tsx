import { Megaphone } from "lucide-react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import type { AnnouncementCounts } from "./comunicados-model"

export function AnnouncementSummary({
  counts,
}: {
  counts: AnnouncementCounts
}) {
  return (
    <section
      aria-label="Resumen de comunicados"
      className="grid gap-3 sm:grid-cols-3"
    >
      <SummaryCard label="Publicados" value={counts.published} />
      <SummaryCard label="Programados" value={counts.scheduled} />
      <SummaryCard label="Borradores" value={counts.draft} />
    </section>
  )
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Frame spacing="xs">
      <FramePanel className="flex items-center gap-3">
        <IconTile variant="soft">
          <Megaphone aria-hidden="true" />
        </IconTile>
        <div className="grid gap-0.5">
          <p className="text-xl font-semibold tabular-nums">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </FramePanel>
    </Frame>
  )
}
