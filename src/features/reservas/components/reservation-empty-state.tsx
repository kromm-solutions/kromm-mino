import type { ReactNode } from "react"
import { IconTile } from "@/components/reui/icon-tile"

export function ReservationEmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <IconTile
        aria-hidden="true"
        className="text-muted-foreground"
        variant="soft"
      >
        {icon}
      </IconTile>
      <h2 className="mt-2 text-sm font-medium">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
