import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  LoaderCircle,
  Megaphone,
  RefreshCw,
} from "lucide-react"
import {
  listAnnouncements,
  type Announcement,
} from "@/components/comunicados/comunicados-api"
import {
  getCondominiumSeats,
  type CondominiumSeatSummary,
} from "@/components/miembros/miembros-api"
import {
  listReservations,
  type ReservationItem,
} from "@/components/reservas/reservas-api"
import {
  formatReservationTime,
  reservationStatusLabels,
  reservationStatusVariants,
} from "@/components/reservas/reservations-model"
import {
  listRequests,
  type ServiceRequest,
} from "@/components/solicitudes/solicitudes-api"
import {
  formatRequestDate,
  statusLabels,
  statusVariants,
} from "@/components/solicitudes/solicitudes-model"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type OverviewData = {
  openRequestsCount: number | null
  newRequestsCount: number
  inProgressRequestsCount: number
  recentRequests: ServiceRequest[]
  pendingReservationsCount: number | null
  approvedReservationsCount: number
  upcomingReservations: ReservationItem[]
  publishedAnnouncementsCount: number | null
  latestAnnouncement: Announcement | null
  seats: CondominiumSeatSummary | null
}

export function DashboardOverview({
  condominiumId,
  canManageSeats,
}: {
  condominiumId: string
  canManageSeats: boolean
}) {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestSequence = useRef(0)

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    setLoading(true)
    setError(null)

    const [requests, reservations, announcements, seatInfo] =
      await Promise.allSettled([
        listRequests(condominiumId),
        listReservations(condominiumId),
        listAnnouncements(condominiumId),
        canManageSeats
          ? getCondominiumSeats(condominiumId)
          : Promise.resolve(null),
      ])

    if (requestId !== requestSequence.current) return

    const coreResults = [requests, reservations, announcements]
    const coreFailures = coreResults.filter(
      (result) => result.status === "rejected"
    ).length
    if (coreFailures === coreResults.length) {
      setData(null)
      setError("No se pudo cargar la actividad reciente del condominio.")
      setLoading(false)
      return
    }

    const now = Date.now()
    const requestList = requests.status === "fulfilled" ? requests.value : []
    const openRequests = requestList.filter(
      (item) => item.status === "new" || item.status === "in_progress"
    )
    const recentRequests = [...requestList]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 5)

    const reservationList =
      reservations.status === "fulfilled" ? reservations.value : []
    const upcomingReservations = [...reservationList]
      .filter(
        ({ reservation }) =>
          (reservation.status === "pending" ||
            reservation.status === "approved") &&
          new Date(reservation.endAt).getTime() >= now
      )
      .sort(
        (a, b) =>
          new Date(a.reservation.startAt).getTime() -
          new Date(b.reservation.startAt).getTime()
      )
      .slice(0, 4)

    const announcementList =
      announcements.status === "fulfilled" ? announcements.value : []
    const publishedAnnouncements = announcementList.filter(
      (item) =>
        item.status === "published" &&
        (!item.expiresAt || new Date(item.expiresAt).getTime() > now)
    )
    const latestAnnouncement =
      [...publishedAnnouncements].sort(
        (a, b) =>
          new Date(b.publishedAt ?? b.updatedAt).getTime() -
          new Date(a.publishedAt ?? a.updatedAt).getTime()
      )[0] ?? null

    setData({
      openRequestsCount:
        requests.status === "fulfilled" ? openRequests.length : null,
      newRequestsCount: openRequests.filter((item) => item.status === "new")
        .length,
      inProgressRequestsCount: openRequests.filter(
        (item) => item.status === "in_progress"
      ).length,
      recentRequests,
      pendingReservationsCount:
        reservations.status === "fulfilled"
          ? reservationList.filter(
              ({ reservation }) => reservation.status === "pending"
            ).length
          : null,
      approvedReservationsCount: reservationList.filter(
        ({ reservation }) => reservation.status === "approved"
      ).length,
      upcomingReservations,
      publishedAnnouncementsCount:
        announcements.status === "fulfilled"
          ? publishedAnnouncements.length
          : null,
      latestAnnouncement,
      seats:
        seatInfo.status === "fulfilled" && seatInfo.value
          ? seatInfo.value.seats
          : null,
    })

    if (coreFailures > 0) {
      setError("Algunos indicadores no pudieron actualizarse.")
    }
    setLoading(false)
  }, [canManageSeats, condominiumId])

  useEffect(() => {
    void refresh()
    return () => {
      requestSequence.current += 1
    }
  }, [refresh])

  const kpis = [
    {
      label: "Solicitudes abiertas",
      value: loading && data === null ? "…" : (data?.openRequestsCount ?? "—"),
      detail: data
        ? `${data.newRequestsCount} nuevas · ${data.inProgressRequestsCount} en proceso`
        : "Casos activos",
      tone:
        (data?.openRequestsCount ?? 0) > 0
          ? ("warning" as const)
          : ("default" as const),
      to: "/solicitudes",
    },
    {
      label: "Reservas pendientes",
      value:
        loading && data === null
          ? "…"
          : (data?.pendingReservationsCount ?? "—"),
      detail: data
        ? `${data.approvedReservationsCount} aprobadas`
        : "Espacios comunes",
      tone:
        (data?.pendingReservationsCount ?? 0) > 0
          ? ("info" as const)
          : ("default" as const),
      to: "/reservas",
    },
    {
      label: "Comunicados vigentes",
      value:
        loading && data === null
          ? "…"
          : (data?.publishedAnnouncementsCount ?? "—"),
      detail: data?.latestAnnouncement
        ? `Último: ${data.latestAnnouncement.title}`
        : "Sin avisos vigentes",
      tone: "default" as const,
      to: "/comunicados",
    },
    ...(canManageSeats
      ? [
          {
            label: "Asientos del plan",
            value:
              loading && data === null
                ? "…"
                : data?.seats
                  ? data.seats.seatLimit === null
                    ? `${data.seats.usedSeats} / ∞`
                    : `${data.seats.usedSeats} / ${data.seats.seatLimit}`
                  : "—",
            detail: data?.seats
              ? `Plan ${data.seats.planName}`
              : "Capacidad del espacio",
            tone: data?.seats?.isAtLimit
              ? ("warning" as const)
              : ("success" as const),
            to: "/miembros",
          },
        ]
      : [
          {
            label: "Próximas reservas",
            value:
              loading && data === null
                ? "…"
                : (data?.upcomingReservations.length ?? 0),
            detail: "Agenda próxima",
            tone: "default" as const,
            to: "/reservas",
          },
        ]),
  ]

  return (
    <section aria-labelledby="overview-title">
      <Frame spacing="sm">
        <FrameHeader className="flex-row items-center justify-between gap-3">
          <div className="min-w-0">
            <FrameTitle id="overview-title">Pulso operativo</FrameTitle>
            <FrameDescription>
              Indicadores clave y actividad reciente del condominio.
            </FrameDescription>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Actualizar resumen"
            onClick={() => void refresh()}
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
          </Button>
        </FrameHeader>

        <FramePanel className="overflow-hidden p-0">
          <div className="@container/kpis border-b">
            <dl className="grid grid-cols-2 gap-px bg-border @xl/kpis:grid-cols-4">
              {kpis.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <dt className="text-xs text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                    {item.value}
                  </dd>
                  <dd
                    className={cn(
                      "truncate text-xs tabular-nums",
                      item.tone === "warning"
                        ? "text-amber-600 dark:text-amber-400"
                        : item.tone === "info"
                          ? "text-blue-600 dark:text-blue-400"
                          : item.tone === "success"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                    )}
                  >
                    {item.detail}
                  </dd>
                </Link>
              ))}
            </dl>
          </div>

          {error && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground"
            >
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                disabled={loading}
              >
                Reintentar
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 divide-y lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center justify-between border-b px-4 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <ClipboardList className="size-3.5" aria-hidden="true" />
                  Solicitudes recientes
                </span>
                <Link
                  to="/solicitudes"
                  className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Ver todas
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </div>
              {loading && data === null ? (
                <div className="flex flex-col gap-2 p-4">
                  <div className="h-10 animate-pulse rounded bg-muted/60" />
                  <div className="h-10 animate-pulse rounded bg-muted/60" />
                </div>
              ) : !data || data.recentRequests.length === 0 ? (
                <div className="flex flex-1 flex-col items-start justify-center gap-1 px-4 py-6 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">
                    Sin solicitudes recientes
                  </p>
                  <p>Los casos registrados aparecerán aquí al instante.</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {data.recentRequests.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/solicitudes"
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/35"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            Actualizada {formatRequestDate(item.updatedAt)}
                          </p>
                        </div>
                        <Badge
                          variant={statusVariants[item.status]}
                          radius="full"
                          size="sm"
                        >
                          {statusLabels[item.status]}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="flex items-center justify-between border-b px-4 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  Agenda de reservas
                </span>
                <Link
                  to="/reservas"
                  className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Ver cronograma
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </div>
              {loading && data === null ? (
                <div className="flex flex-col gap-2 p-4">
                  <div className="h-10 animate-pulse rounded bg-muted/60" />
                  <div className="h-10 animate-pulse rounded bg-muted/60" />
                </div>
              ) : !data || data.upcomingReservations.length === 0 ? (
                <div className="flex flex-1 flex-col items-start justify-center gap-1 px-4 py-6 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">
                    No hay reservas próximas
                  </p>
                  <p>
                    Las solicitudes de espacios comunes pendientes o aprobadas
                    se listarán aquí.
                  </p>
                </div>
              ) : (
                <ul className="divide-y">
                  {data.upcomingReservations.map((entry) => (
                    <li key={entry.reservation.id}>
                      <Link
                        to="/reservas"
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/35"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {entry.spaceName} · Filial {entry.unitNumber}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {formatReservationTime(
                              entry.reservation.startAt,
                              "UTC"
                            )}
                          </p>
                        </div>
                        <Badge
                          variant={
                            reservationStatusVariants[entry.reservation.status]
                          }
                          radius="full"
                          size="sm"
                        >
                          {reservationStatusLabels[entry.reservation.status]}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {data?.latestAnnouncement && (
                <Link
                  to="/comunicados"
                  className="mt-auto flex items-start gap-2.5 border-t bg-muted/25 px-4 py-3 text-xs transition-colors hover:bg-muted/40"
                >
                  <Megaphone
                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      Último comunicado: {data.latestAnnouncement.title}
                    </p>
                    <p className="line-clamp-1 text-muted-foreground">
                      {data.latestAnnouncement.body}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </FramePanel>
      </Frame>
    </section>
  )
}
