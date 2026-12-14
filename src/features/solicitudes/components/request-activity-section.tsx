import {
  ArrowRightLeft,
  CircleAlert,
  ClipboardPlus,
  History,
  MessageSquare,
  UserRound,
} from "lucide-react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline"
import { Skeleton } from "@/components/ui/skeleton"
import { formatRequestDate, statusLabels } from "../lib/solicitudes-model"
import type { RequestActivity } from "@/components/solicitudes/solicitudes-api"

export function RequestActivitySection({
  activity,
  loading,
  error,
}: {
  activity: RequestActivity[]
  loading: boolean
  error: string | null
}) {
  return (
    <section className="grid gap-3" aria-label="Actividad de la solicitud">
      <h3 className="text-sm font-semibold">Actividad</h3>
      <Frame spacing="sm">
        <FramePanel className="grid gap-3">
          {loading ? (
            <div className="grid gap-4" role="status">
              <span className="sr-only">Cargando actividad…</span>
              {[0, 1, 2].map((step) => (
                <div key={step} className="flex items-start gap-3">
                  <Skeleton className="size-6 shrink-0 rounded-full" />
                  <div className="grid flex-1 gap-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <p
              className="flex items-center gap-2 text-sm text-destructive"
              role="alert"
            >
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {error}
            </p>
          ) : activity.length === 0 ? (
            <div className="flex items-center gap-3">
              <IconTile size="sm" variant="soft" aria-hidden="true">
                <History />
              </IconTile>
              <p className="text-sm text-muted-foreground">
                Aún no hay actividad registrada.
              </p>
            </div>
          ) : (
            <Timeline value={activity.length} className="ps-2">
              {[...activity].reverse().map((item, index) => (
                <TimelineItem key={item.id} step={index + 1}>
                  <TimelineHeader>
                    <TimelineSeparator />
                    <TimelineTitle>{activityLabel(item)}</TimelineTitle>
                    <TimelineIndicator className="flex size-6 items-center justify-center border-none bg-primary/10 text-primary group-data-completed/timeline-item:bg-primary group-data-completed/timeline-item:text-primary-foreground">
                      {activityIcon(item.type)}
                    </TimelineIndicator>
                  </TimelineHeader>
                  <TimelineContent className="grid gap-1">
                    <p>{item.actorName}</p>
                    {item.note && (
                      <p className="rounded-lg bg-muted/50 px-3 py-2 whitespace-pre-wrap text-foreground">
                        {item.note}
                      </p>
                    )}
                    <TimelineDate
                      dateTime={item.createdAt}
                      className="mt-1 mb-0"
                    >
                      {formatRequestDate(item.createdAt)}
                    </TimelineDate>
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          )}
        </FramePanel>
      </Frame>
    </section>
  )
}

function activityLabel(activity: RequestActivity) {
  if (activity.type === "created") return "Solicitud creada"
  if (activity.type === "status_changed") {
    const previous = activity.fromStatus
      ? statusLabels[activity.fromStatus]
      : "—"
    const next = activity.toStatus ? statusLabels[activity.toStatus] : "—"
    return `Estado cambiado: ${previous} → ${next}`
  }
  if (activity.type === "assignee_changed") return "Asignación actualizada"
  return "Comentario"
}

function activityIcon(type: RequestActivity["type"]) {
  const className = "size-3.5"
  if (type === "created") {
    return <ClipboardPlus aria-hidden="true" className={className} />
  }
  if (type === "status_changed") {
    return <ArrowRightLeft aria-hidden="true" className={className} />
  }
  if (type === "assignee_changed") {
    return <UserRound aria-hidden="true" className={className} />
  }
  return <MessageSquare aria-hidden="true" className={className} />
}
