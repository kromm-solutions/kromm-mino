import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { Frame, FramePanel } from "@/components/reui/frame"
import { cn } from "@/lib/utils"

export type KpiItem = {
  label: string
  value: string | number
  detail?: ReactNode
  tone?: "default" | "success" | "warning" | "info" | "destructive"
  to?: string
}

const toneClasses: Record<NonNullable<KpiItem["tone"]>, string> = {
  default: "text-muted-foreground",
  success: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
  info: "text-blue-600 dark:text-blue-400",
  destructive: "text-destructive",
}

const columnGridClasses: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 @sm/kpis:grid-cols-2",
  3: "grid-cols-1 @md/kpis:grid-cols-3",
  4: "grid-cols-2 @xl/kpis:grid-cols-4",
}

export function KpiStrip({
  items,
  columns,
  ariaLabel,
}: {
  items: KpiItem[]
  columns?: 2 | 3 | 4
  ariaLabel?: string
}) {
  const count: 2 | 3 | 4 =
    columns ?? (items.length <= 2 ? 2 : items.length === 3 ? 3 : 4)
  return (
    <Frame spacing="sm">
      <FramePanel className="overflow-hidden p-0">
        <div className="@container/kpis" aria-label={ariaLabel}>
          <dl className={cn("grid gap-px bg-border", columnGridClasses[count])}>
            {items.map((item) => {
              const inner = (
                <>
                  <dt className="text-xs text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {item.value}
                  </dd>
                  {item.detail !== undefined && (
                    <dd
                      className={cn(
                        "min-w-0 text-xs tabular-nums",
                        (typeof item.detail === "string" ||
                          typeof item.detail === "number") &&
                          "truncate",
                        toneClasses[item.tone ?? "default"]
                      )}
                    >
                      {item.detail}
                    </dd>
                  )}
                </>
              )

              if (item.to) {
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    {inner}
                  </Link>
                )
              }

              return (
                <div
                  key={item.label}
                  className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3"
                >
                  {inner}
                </div>
              )
            })}
          </dl>
        </div>
      </FramePanel>
    </Frame>
  )
}
