import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { es } from "date-fns/locale"
import {
  ArrowRight,
  Building,
  CalendarClock,
  CarFront,
  CheckSquare,
  ClipboardList,
  Mail,
  Megaphone,
  RotateCcw,
  SlidersHorizontal,
  Users,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"
import type { Condominium } from "@/components/app-shell/condominium-context"
import { KpiStrip } from "@/components/app-shell/kpi-strip"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import {
  listChecklistRuns,
  listChecklists,
} from "@/features/checklists/services/checklists-api"
import { getActiveVersion } from "@/features/checklists/lib/checklists-formatters"
import {
  listAnnouncements,
  type Announcement,
} from "@/features/comunicados/services/comunicados-api"
import { listParkingDirectory } from "@/features/estacionamientos/services/parking-api"
import { listFiliales } from "@/features/filiales/services/filiales-api"
import {
  getCondominiumSeats,
  type CondominiumSeatSummary,
} from "@/features/miembros/services/miembros-api"
import {
  listReservations,
  type ReservationItem,
} from "@/features/reservas/services/reservas-api"
import {
  formatReservationTime,
  reservationStatusLabels,
  reservationStatusVariants,
} from "@/features/reservas/types/reservations-model"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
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
import {
  listRequestCategories,
  listRequests,
  type RequestCategory,
  type RequestStatus,
  type ServiceRequest,
} from "@/features/solicitudes/services/solicitudes-api"
import {
  formatRequestShortDate,
  statusLabels,
  statusVariants,
} from "@/features/solicitudes/types/solicitudes-model"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type OverviewData = {
  requests: ServiceRequest[]
  categories: RequestCategory[]
  reservations: ReservationItem[]
  publishedAnnouncementsCount: number | null
  latestAnnouncement: Announcement | null
  seats: CondominiumSeatSummary | null
  filiales: { total: number; active: number } | null
  parking: { total: number; assigned: number; available: number } | null
  checklists: { total: number; ready: number; inProgress: number } | null
}

const statusChartColors: Record<RequestStatus, string> = {
  new: "var(--info)",
  in_progress: "var(--warning)",
  resolved: "var(--success)",
  closed: "var(--muted-foreground)",
}

const statusChartConfig: ChartConfig = {
  count: {
    label: "Solicitudes",
  },
  new: {
    label: "Nuevas",
    color: "var(--info)",
  },
  in_progress: {
    label: "En proceso",
    color: "var(--warning)",
  },
  resolved: {
    label: "Resueltas",
    color: "var(--success)",
  },
  closed: {
    label: "Cerradas",
    color: "var(--muted-foreground)",
  },
}

const categoryChartConfig: ChartConfig = {
  count: {
    label: "Solicitudes",
    color: "var(--primary)",
  },
}

function sameLocalDay(isoDate: string, target: Date) {
  const date = new Date(isoDate)
  return (
    date.getFullYear() === target.getFullYear() &&
    date.getMonth() === target.getMonth() &&
    date.getDate() === target.getDate()
  )
}

type DashboardWidgetKey = "kpis" | "demand" | "tray" | "agenda" | "operations"
type WidgetVisibility = Record<DashboardWidgetKey, boolean>

const WIDGETS_STORAGE_KEY = "krommino.dashboard.widgets.v1"

const defaultWidgetVisibility: WidgetVisibility = {
  kpis: true,
  demand: true,
  tray: true,
  agenda: true,
  operations: true,
}

const widgetOptions: Array<{
  key: DashboardWidgetKey
  label: string
  description: string
}> = [
  {
    key: "kpis",
    label: "Indicadores clave",
    description: "Resumen superior con métricas operativas y uso de asientos.",
  },
  {
    key: "demand",
    label: "Demanda de solicitudes",
    description: "Gráficos interactivos por estado y categoría.",
  },
  {
    key: "tray",
    label: "Bandeja de solicitudes",
    description: "Casos abiertos y actividad reciente en cola.",
  },
  {
    key: "agenda",
    label: "Calendario y agenda",
    description: "Selector mensual con línea de tiempo de reservas.",
  },
  {
    key: "operations",
    label: "Estado operativo y avisos",
    description: "Parqueos, checklists vigentes, comunicado y accesos rápidos.",
  },
]

function loadWidgetVisibility(): WidgetVisibility {
  if (typeof window === "undefined") return defaultWidgetVisibility
  try {
    const raw = window.localStorage.getItem(WIDGETS_STORAGE_KEY)
    if (!raw) return defaultWidgetVisibility
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>
    return {
      kpis:
        typeof parsed.kpis === "boolean"
          ? parsed.kpis
          : defaultWidgetVisibility.kpis,
      demand:
        typeof parsed.demand === "boolean"
          ? parsed.demand
          : defaultWidgetVisibility.demand,
      tray:
        typeof parsed.tray === "boolean"
          ? parsed.tray
          : defaultWidgetVisibility.tray,
      agenda:
        typeof parsed.agenda === "boolean"
          ? parsed.agenda
          : defaultWidgetVisibility.agenda,
      operations:
        typeof parsed.operations === "boolean"
          ? parsed.operations
          : defaultWidgetVisibility.operations,
    }
  } catch {
    return defaultWidgetVisibility
  }
}

export function DashboardOverview({
  condominiumId,
  role,
  canManageSeats,
  customizeOpen = false,
  onCustomizeOpenChange,
}: {
  condominiumId: string
  role: Condominium["role"]
  canManageSeats: boolean
  customizeOpen?: boolean
  onCustomizeOpenChange?: (open: boolean) => void
}) {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [visibility, setVisibility] = useState<WidgetVisibility>(() =>
    loadWidgetVisibility()
  )
  const requestSequence = useRef(0)

  function updateVisibility(key: DashboardWidgetKey, nextValue: boolean) {
    setVisibility((current) => {
      const next = { ...current, [key]: nextValue }
      try {
        window.localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota or restricted browsing failures.
      }
      return next
    })
  }

  function resetVisibility() {
    setVisibility(defaultWidgetVisibility)
    try {
      window.localStorage.setItem(
        WIDGETS_STORAGE_KEY,
        JSON.stringify(defaultWidgetVisibility)
      )
    } catch {
      // Ignore storage failures.
    }
  }

  const canOperateSpaces =
    role === "owner" || role === "manager" || role === "security"
  const canReadFiliales = role === "owner" || role === "manager"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    setLoading(true)
    setError(null)

    const [
      requests,
      categories,
      reservations,
      announcements,
      seatInfo,
      filialesInfo,
      parkingInfo,
      checklistsInfo,
      checklistRunsInfo,
    ] = await Promise.allSettled([
      listRequests(condominiumId),
      listRequestCategories(condominiumId),
      listReservations(condominiumId),
      listAnnouncements(condominiumId),
      canManageSeats
        ? getCondominiumSeats(condominiumId)
        : Promise.resolve(null),
      canReadFiliales ? listFiliales(condominiumId) : Promise.resolve(null),
      canOperateSpaces
        ? listParkingDirectory(condominiumId)
        : Promise.resolve(null),
      canOperateSpaces ? listChecklists(condominiumId) : Promise.resolve(null),
      canOperateSpaces
        ? listChecklistRuns(condominiumId)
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
    const categoryList =
      categories.status === "fulfilled" ? categories.value : []
    const reservationList =
      reservations.status === "fulfilled" ? reservations.value : []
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

    const filialItems =
      filialesInfo.status === "fulfilled" && filialesInfo.value
        ? filialesInfo.value
        : null
    const parkingSpaces =
      parkingInfo.status === "fulfilled" && parkingInfo.value
        ? parkingInfo.value
        : null
    const checklistItems =
      checklistsInfo.status === "fulfilled" && checklistsInfo.value
        ? checklistsInfo.value
        : null
    const checklistRuns =
      checklistRunsInfo.status === "fulfilled" && checklistRunsInfo.value
        ? checklistRunsInfo.value
        : []

    setData({
      requests: requestList,
      categories: categoryList,
      reservations: reservationList,
      publishedAnnouncementsCount:
        announcements.status === "fulfilled"
          ? publishedAnnouncements.length
          : null,
      latestAnnouncement,
      seats:
        seatInfo.status === "fulfilled" && seatInfo.value
          ? seatInfo.value.seats
          : null,
      filiales: filialItems
        ? {
            total: filialItems.length,
            active: filialItems.filter((item) => item.status === "active")
              .length,
          }
        : null,
      parking: parkingSpaces
        ? {
            total: parkingSpaces.length,
            assigned: parkingSpaces.filter((space) => space.filialId !== null)
              .length,
            available: parkingSpaces.filter(
              (space) =>
                space.filialId === null && space.status === "operational"
            ).length,
          }
        : null,
      checklists: checklistItems
        ? {
            total: checklistItems.length,
            ready: checklistItems.filter((item) => getActiveVersion(item))
              .length,
            inProgress: checklistRuns.filter(
              (entry) => entry.run.status === "in_progress"
            ).length,
          }
        : null,
    })

    if (coreFailures > 0) {
      setError("Algunos indicadores no pudieron actualizarse.")
    }
    setLoading(false)
  }, [canManageSeats, canOperateSpaces, canReadFiliales, condominiumId])

  useEffect(() => {
    void refresh()
    return () => {
      requestSequence.current += 1
    }
  }, [refresh])

  const computed = useMemo(() => {
    const requests = data?.requests ?? []
    const categories = data?.categories ?? []
    const reservations = data?.reservations ?? []
    const now = Date.now()

    const categoryMap = new Map(
      categories.map((category) => [category.id, category.name])
    )
    const newCount = requests.filter((r) => r.status === "new").length
    const inProgressCount = requests.filter(
      (r) => r.status === "in_progress"
    ).length
    const resolvedCount = requests.filter((r) => r.status === "resolved").length
    const closedCount = requests.filter((r) => r.status === "closed").length
    const openCount = newCount + inProgressCount

    const sortedRequests = [...requests].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    const openRequests = sortedRequests
      .filter((r) => r.status === "new" || r.status === "in_progress")
      .slice(0, 6)
    const recentRequests = sortedRequests.slice(0, 6)

    const statusSeries = (
      ["new", "in_progress", "resolved", "closed"] as RequestStatus[]
    ).map((status) => ({
      key: status,
      label: statusLabels[status],
      count:
        status === "new"
          ? newCount
          : status === "in_progress"
            ? inProgressCount
            : status === "resolved"
              ? resolvedCount
              : closedCount,
      fill: statusChartColors[status],
    }))

    const categoryCounts = new Map<string, number>()
    for (const item of requests) {
      const name = categoryMap.get(item.categoryId) ?? "General"
      categoryCounts.set(name, (categoryCounts.get(name) ?? 0) + 1)
    }
    const categorySeries = [...categoryCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)

    const activeReservations = [...reservations]
      .filter(
        ({ reservation }) =>
          reservation.status === "pending" || reservation.status === "approved"
      )
      .sort(
        (a, b) =>
          new Date(a.reservation.startAt).getTime() -
          new Date(b.reservation.startAt).getTime()
      )

    const upcomingReservations = activeReservations.filter(
      ({ reservation }) => new Date(reservation.endAt).getTime() >= now
    )

    const reservedDates = activeReservations.map(
      ({ reservation }) => new Date(reservation.startAt)
    )

    const filteredReservations = selectedDate
      ? activeReservations.filter(({ reservation }) =>
          sameLocalDay(reservation.startAt, selectedDate)
        )
      : upcomingReservations

    return {
      categoryMap,
      newCount,
      inProgressCount,
      openCount,
      openRequests,
      recentRequests,
      statusSeries,
      categorySeries,
      pendingReservationsCount: reservations.filter(
        ({ reservation }) => reservation.status === "pending"
      ).length,
      approvedReservationsCount: reservations.filter(
        ({ reservation }) => reservation.status === "approved"
      ).length,
      upcomingReservations,
      filteredReservations: filteredReservations.slice(0, 5),
      reservedDates,
    }
  }, [data, selectedDate])

  const kpis = [
    {
      label: "Solicitudes abiertas",
      value: loading && data === null ? "…" : computed.openCount,
      detail: data
        ? `${computed.newCount} ${computed.newCount === 1 ? "nueva" : "nuevas"} · ${computed.inProgressCount} en proceso`
        : "Casos activos",
      tone:
        computed.openCount > 0 ? ("warning" as const) : ("default" as const),
      to: "/solicitudes",
    },
    {
      label: "Reservas activas",
      value:
        loading && data === null ? "…" : computed.upcomingReservations.length,
      detail: data
        ? `${computed.pendingReservationsCount} ${computed.pendingReservationsCount === 1 ? "pendiente" : "pendientes"} · ${computed.approvedReservationsCount} ${computed.approvedReservationsCount === 1 ? "aprobada" : "aprobadas"}`
        : "Espacios comunes",
      tone:
        computed.pendingReservationsCount > 0
          ? ("info" as const)
          : ("default" as const),
      to: "/reservas",
    },
    ...(data?.filiales
      ? [
          {
            label: "Filiales activas",
            value: `${data.filiales.active} / ${data.filiales.total}`,
            detail:
              data.filiales.total === data.filiales.active
                ? "Catálogo al día"
                : `${data.filiales.total - data.filiales.active} inactivas`,
            tone: "default" as const,
            to: "/filiales",
          },
        ]
      : [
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
        ]),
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
            detail: data?.seats ? (
              <SeatUsageBar
                usedSeats={data.seats.usedSeats}
                seatLimit={data.seats.seatLimit}
                showBreakdown={false}
                className="pt-1"
              />
            ) : (
              "Capacidad del espacio"
            ),
            tone: data?.seats?.isAtLimit
              ? ("warning" as const)
              : ("success" as const),
            to: "/miembros",
          },
        ]
      : [
          {
            label: "Total de solicitudes",
            value:
              loading && data === null ? "…" : (data?.requests.length ?? 0),
            detail: "Historial visible",
            tone: "default" as const,
            to: "/solicitudes",
          },
        ]),
  ]

  const parkingPercent =
    data?.parking && data.parking.total > 0
      ? Math.round((data.parking.assigned / data.parking.total) * 100)
      : 0
  const checklistsPercent =
    data?.checklists && data.checklists.total > 0
      ? Math.round((data.checklists.ready / data.checklists.total) * 100)
      : 0

  const hasLeftColumn = visibility.demand || visibility.tray
  const hasRightColumn = visibility.agenda || visibility.operations
  const hasAnyVisibleWidget = visibility.kpis || hasLeftColumn || hasRightColumn
  const visibleCount = Object.values(visibility).filter(Boolean).length

  return (
    <>
      <div className="flex flex-col gap-6">
        {visibility.kpis && (
          <KpiStrip ariaLabel="Indicadores clave del condominio" items={kpis} />
        )}

        {error && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground"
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

        {!hasAnyVisibleWidget && (
          <Frame spacing="sm">
            <FramePanel className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  Ocultaste todas las tarjetas del panel
                </p>
                <p className="text-xs text-muted-foreground">
                  Activa uno o más bloques desde Personalizar para volver a
                  visualizar la actividad del condominio.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetVisibility}
                >
                  <RotateCcw aria-hidden="true" />
                  Restablecer vista
                </Button>
                {onCustomizeOpenChange && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onCustomizeOpenChange(true)}
                  >
                    <SlidersHorizontal aria-hidden="true" />
                    Personalizar
                  </Button>
                )}
              </div>
            </FramePanel>
          </Frame>
        )}

        {(hasLeftColumn || hasRightColumn) && (
          <div
            className={
              hasLeftColumn && hasRightColumn
                ? "grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
                : "grid gap-6"
            }
          >
            {hasLeftColumn && (
              <div className="flex min-w-0 flex-col gap-6">
                {visibility.demand && (
                  <Frame spacing="sm">
                    <Tabs defaultValue="status">
                      <FrameHeader className="flex-row items-center justify-between gap-3">
                        <div className="min-w-0">
                          <FrameTitle>Demanda de solicitudes</FrameTitle>
                          <FrameDescription className="truncate">
                            Distribución por estado y categoría operativa.
                          </FrameDescription>
                        </div>
                        <TabsList className="shrink-0">
                          <TabsTrigger value="status">Estado</TabsTrigger>
                          <TabsTrigger value="category">Categoría</TabsTrigger>
                        </TabsList>
                      </FrameHeader>

                      <FramePanel>
                        <TabsContent value="status" className="mt-0">
                          {data && data.requests.length === 0 ? (
                            <div className="flex h-48 flex-col items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
                              <p className="font-medium text-foreground">
                                Sin datos de solicitudes aún
                              </p>
                              <p className="text-xs">
                                Las solicitudes registradas aparecerán agrupadas
                                por estado aquí.
                              </p>
                            </div>
                          ) : (
                            <ChartContainer
                              config={statusChartConfig}
                              className="h-52 w-full"
                            >
                              <BarChart
                                data={computed.statusSeries}
                                margin={{
                                  top: 8,
                                  right: 8,
                                  left: -16,
                                  bottom: 0,
                                }}
                              >
                                <CartesianGrid vertical={false} />
                                <XAxis
                                  dataKey="label"
                                  tickLine={false}
                                  axisLine={false}
                                  tickMargin={8}
                                />
                                <YAxis
                                  allowDecimals={false}
                                  tickLine={false}
                                  axisLine={false}
                                />
                                <ChartTooltip
                                  cursor={{
                                    fill: "var(--muted)",
                                    opacity: 0.45,
                                  }}
                                  content={<ChartTooltipContent hideLabel />}
                                />
                                <Bar
                                  dataKey="count"
                                  isAnimationActive={false}
                                  radius={[6, 6, 0, 0]}
                                  maxBarSize={52}
                                >
                                  {computed.statusSeries.map((entry) => (
                                    <Cell key={entry.key} fill={entry.fill} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ChartContainer>
                          )}
                        </TabsContent>

                        <TabsContent value="category" className="mt-0">
                          {computed.categorySeries.length === 0 ? (
                            <div className="flex h-48 flex-col items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
                              <p className="font-medium text-foreground">
                                Sin categorías con solicitudes
                              </p>
                              <p className="text-xs">
                                Crea solicitudes para visualizar la carga por
                                área.
                              </p>
                            </div>
                          ) : (
                            <ChartContainer
                              config={categoryChartConfig}
                              className="h-52 w-full"
                            >
                              <BarChart
                                data={computed.categorySeries}
                                layout="vertical"
                                margin={{
                                  top: 4,
                                  right: 16,
                                  left: 8,
                                  bottom: 0,
                                }}
                              >
                                <CartesianGrid horizontal={false} />
                                <XAxis
                                  type="number"
                                  allowDecimals={false}
                                  tickLine={false}
                                  axisLine={false}
                                />
                                <YAxis
                                  type="category"
                                  dataKey="name"
                                  width={110}
                                  tickLine={false}
                                  axisLine={false}
                                />
                                <ChartTooltip
                                  cursor={{
                                    fill: "var(--muted)",
                                    opacity: 0.45,
                                  }}
                                  content={<ChartTooltipContent hideLabel />}
                                />
                                <Bar
                                  dataKey="count"
                                  isAnimationActive={false}
                                  fill="var(--primary)"
                                  radius={[0, 6, 6, 0]}
                                  maxBarSize={28}
                                />
                              </BarChart>
                            </ChartContainer>
                          )}
                        </TabsContent>
                      </FramePanel>
                    </Tabs>
                  </Frame>
                )}

                {visibility.tray && (
                  <Frame spacing="sm">
                    <Tabs defaultValue="open">
                      <FrameHeader className="flex-row items-center justify-between gap-3">
                        <div className="min-w-0">
                          <FrameTitle className="flex items-center gap-2">
                            <ClipboardList
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              Bandeja de solicitudes
                            </span>
                          </FrameTitle>
                          <FrameDescription className="truncate">
                            Casos prioritarios y actividad reciente.
                          </FrameDescription>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <TabsList>
                            <TabsTrigger value="open">
                              Abiertas ({computed.openRequests.length})
                            </TabsTrigger>
                            <TabsTrigger value="all">Todas</TabsTrigger>
                          </TabsList>
                          <Link
                            to="/solicitudes"
                            className="hidden items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline sm:inline-flex"
                          >
                            Ver tablero
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </Link>
                        </div>
                      </FrameHeader>

                      <FramePanel className="overflow-hidden p-0">
                        {(["open", "all"] as const).map((tabKey) => {
                          const rows =
                            tabKey === "open"
                              ? computed.openRequests
                              : computed.recentRequests
                          return (
                            <TabsContent
                              key={tabKey}
                              value={tabKey}
                              className="mt-0"
                            >
                              {loading && data === null ? (
                                <div className="flex flex-col gap-2 p-4">
                                  <div className="h-11 animate-pulse rounded bg-muted/60" />
                                  <div className="h-11 animate-pulse rounded bg-muted/60" />
                                </div>
                              ) : rows.length === 0 ? (
                                <div className="flex flex-col items-start gap-1 px-4 py-8 text-xs text-muted-foreground">
                                  <p className="font-medium text-foreground">
                                    {tabKey === "open"
                                      ? "No hay solicitudes abiertas"
                                      : "Sin solicitudes recientes"}
                                  </p>
                                  <p>
                                    Los casos registrados se mostrarán aquí con
                                    su estado actual.
                                  </p>
                                </div>
                              ) : (
                                <ul className="divide-y">
                                  {rows.map((item) => {
                                    const categoryName =
                                      computed.categoryMap.get(
                                        item.categoryId
                                      ) ?? "General"
                                    return (
                                      <li key={item.id}>
                                        <Link
                                          to="/solicitudes"
                                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/35"
                                        >
                                          <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-foreground">
                                              {item.title}
                                            </p>
                                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                                              <span>{categoryName}</span>
                                              <span>·</span>
                                              <span className="tabular-nums">
                                                {formatRequestShortDate(
                                                  item.updatedAt
                                                )}
                                              </span>
                                            </p>
                                          </div>
                                          <Badge
                                            variant={
                                              statusVariants[item.status]
                                            }
                                            radius="full"
                                          >
                                            {statusLabels[item.status]}
                                          </Badge>
                                        </Link>
                                      </li>
                                    )
                                  })}
                                </ul>
                              )}
                            </TabsContent>
                          )
                        })}
                      </FramePanel>
                    </Tabs>
                  </Frame>
                )}
              </div>
            )}

            {hasRightColumn && (
              <div className="flex min-w-0 flex-col gap-6">
                {visibility.agenda && (
                  <Frame spacing="sm">
                    <FrameHeader className="flex-row items-center justify-between gap-3">
                      <div className="min-w-0">
                        <FrameTitle className="flex items-center gap-2">
                          <CalendarClock
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span className="truncate">Calendario y agenda</span>
                        </FrameTitle>
                        <FrameDescription className="truncate">
                          {selectedDate
                            ? `Reservas del ${selectedDate.toLocaleDateString("es-CR", { dateStyle: "medium" })}`
                            : "Próximos usos de espacios comunes."}
                        </FrameDescription>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {selectedDate && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedDate(undefined)}
                          >
                            Ver todas
                          </Button>
                        )}
                        <Link
                          to="/reservas"
                          className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          Cronograma
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </FrameHeader>

                    <FramePanel>
                      <div className="@container/agenda">
                        <div className="grid gap-5 @[350px]/agenda:grid-cols-[auto_minmax(0,1fr)] @[350px]/agenda:items-start">
                          <div className="flex justify-center rounded-lg border bg-muted/15 p-1.5">
                            <Calendar
                              mode="single"
                              locale={es}
                              selected={selectedDate}
                              onSelect={setSelectedDate}
                              className="p-1 [--cell-size:--spacing(6.5)]"
                              modifiers={{ reserved: computed.reservedDates }}
                              modifiersClassNames={{
                                reserved:
                                  "relative after:absolute after:bottom-0.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-primary",
                              }}
                            />
                          </div>

                          <div className="min-w-0">
                            {loading && data === null ? (
                              <div className="flex flex-col gap-2">
                                <div className="h-12 animate-pulse rounded bg-muted/60" />
                                <div className="h-12 animate-pulse rounded bg-muted/60" />
                              </div>
                            ) : computed.filteredReservations.length === 0 ? (
                              <div className="flex min-h-40 flex-col items-start justify-center gap-1 rounded-lg bg-muted/20 p-4 text-xs text-muted-foreground">
                                <p className="font-medium text-foreground">
                                  {selectedDate
                                    ? "Sin reservas en la fecha elegida"
                                    : "Sin reservas próximas"}
                                </p>
                                <p>
                                  {selectedDate
                                    ? "Elige otra fecha o limpia el filtro para ver toda la agenda."
                                    : "Las reservas aprobadas o pendientes se mostrarán aquí."}
                                </p>
                              </div>
                            ) : (
                              <Timeline
                                defaultValue={
                                  computed.filteredReservations.length
                                }
                                className="ps-1"
                              >
                                {computed.filteredReservations.map(
                                  (entry, index) => (
                                    <TimelineItem
                                      key={entry.reservation.id}
                                      step={index + 1}
                                    >
                                      <TimelineSeparator />
                                      <TimelineIndicator />
                                      <TimelineHeader className="flex flex-wrap items-center justify-between gap-2">
                                        <TimelineTitle className="truncate">
                                          {entry.spaceName}
                                        </TimelineTitle>
                                        <Badge
                                          variant={
                                            reservationStatusVariants[
                                              entry.reservation.status
                                            ]
                                          }
                                          radius="full"
                                        >
                                          {
                                            reservationStatusLabels[
                                              entry.reservation.status
                                            ]
                                          }
                                        </Badge>
                                      </TimelineHeader>
                                      <TimelineDate>
                                        {formatReservationTime(
                                          entry.reservation.startAt,
                                          "UTC"
                                        )}
                                      </TimelineDate>
                                      <TimelineContent className="text-xs">
                                        Filial {entry.unitNumber}
                                      </TimelineContent>
                                    </TimelineItem>
                                  )
                                )}
                              </Timeline>
                            )}
                          </div>
                        </div>
                      </div>
                    </FramePanel>
                  </Frame>
                )}

                {visibility.operations && (
                  <Frame spacing="sm">
                    <FrameHeader className="flex-row items-center justify-between gap-3">
                      <div className="min-w-0">
                        <FrameTitle>Estado operativo y avisos</FrameTitle>
                        <FrameDescription className="truncate">
                          Capacidad de áreas, comunicado vigente y accesos
                          rápidos.
                        </FrameDescription>
                      </div>
                    </FrameHeader>
                    <FramePanel className="grid gap-4">
                      {(data?.parking || data?.checklists) && (
                        <div className="grid gap-3">
                          {data.parking && (
                            <Link
                              to="/estacionamientos"
                              className="-mx-1.5 grid gap-1.5 rounded-lg p-1.5 transition-colors hover:bg-muted/35"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <CarFront
                                    className="size-3.5 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                  Estacionamientos asignados
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                  {data.parking.assigned} de{" "}
                                  {data.parking.total} ({parkingPercent}%)
                                </span>
                              </div>
                              <Progress value={parkingPercent} />
                            </Link>
                          )}

                          {data.checklists && (
                            <Link
                              to="/checklists"
                              className="-mx-1.5 grid gap-1.5 rounded-lg p-1.5 transition-colors hover:bg-muted/35"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <CheckSquare
                                    className="size-3.5 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                  Checklists operativos activos
                                </span>
                                <span className="text-muted-foreground tabular-nums">
                                  {data.checklists.ready} de{" "}
                                  {data.checklists.total}
                                  {data.checklists.inProgress > 0
                                    ? ` · ${data.checklists.inProgress} en curso`
                                    : ""}
                                </span>
                              </div>
                              <Progress value={checklistsPercent} />
                            </Link>
                          )}
                        </div>
                      )}

                      {data?.latestAnnouncement ? (
                        <Link
                          to="/comunicados"
                          className="grid gap-1 rounded-lg border bg-muted/20 p-3.5 transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5 font-medium text-foreground">
                              <Megaphone
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Último comunicado
                            </span>
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            {data.latestAnnouncement.title}
                          </p>
                          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {data.latestAnnouncement.body}
                          </p>
                        </Link>
                      ) : (
                        <Link
                          to="/comunicados"
                          className="flex items-center justify-between rounded-lg bg-muted/20 p-3.5 text-xs text-muted-foreground transition-colors hover:bg-muted/35"
                        >
                          <span className="flex items-center gap-2">
                            <Megaphone
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            Sin comunicados vigentes en este momento.
                          </span>
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      )}

                      {canReadFiliales && (
                        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="justify-start"
                            render={<Link to="/filiales" />}
                          >
                            <Building aria-hidden="true" />
                            Filiales
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="justify-start"
                            render={<Link to="/miembros" />}
                          >
                            <Users aria-hidden="true" />
                            Miembros
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="col-span-2 justify-start sm:col-span-1"
                            render={<Link to="/mensajeria" />}
                          >
                            <Mail aria-hidden="true" />
                            Mensajería
                          </Button>
                        </div>
                      )}
                    </FramePanel>
                  </Frame>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <Sheet
        open={customizeOpen}
        onOpenChange={(nextOpen) => onCustomizeOpenChange?.(nextOpen)}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-md"
        >
          <SheetHeader className="border-b">
            <SheetTitle>Personalizar panel</SheetTitle>
            <SheetDescription>
              Elige los módulos visibles en el panel ({visibleCount} de{" "}
              {widgetOptions.length} activos). Esta preferencia se guarda en tu
              navegador.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-3 px-4">
            {widgetOptions.map((option) => (
              <label
                key={option.key}
                htmlFor={`widget-${option.key}`}
                className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border bg-muted/20 p-3.5 transition-colors hover:bg-muted/35"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {option.description}
                  </span>
                </div>
                <Switch
                  id={`widget-${option.key}`}
                  checked={visibility[option.key]}
                  onCheckedChange={(checked) =>
                    updateVisibility(option.key, checked)
                  }
                />
              </label>
            ))}
          </div>

          <SheetFooter className="border-t sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetVisibility}
            >
              <RotateCcw aria-hidden="true" />
              Restablecer
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onCustomizeOpenChange?.(false)}
            >
              Listo
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
