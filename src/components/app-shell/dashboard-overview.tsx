import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  LoaderCircle,
  Megaphone,
  RefreshCw,
} from "lucide-react"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { listAnnouncements } from "@/components/comunicados/comunicados-api"
import { listReservations } from "@/components/reservas/reservas-api"
import { listRequests } from "@/components/solicitudes/solicitudes-api"

type Overview = {
  openRequests: number | null
  pendingReservations: number | null
  publishedAnnouncements: number | null
}

const metricConfig = [
  {
    key: "openRequests",
    label: "Solicitudes abiertas",
    description: "Casos nuevos o en proceso.",
    to: "/solicitudes",
    icon: ClipboardList,
  },
  {
    key: "pendingReservations",
    label: "Reservas pendientes",
    description: "Esperan respuesta o confirmación.",
    to: "/reservas",
    icon: CalendarDays,
  },
  {
    key: "publishedAnnouncements",
    label: "Comunicados publicados",
    description: "Avisos visibles para la comunidad.",
    to: "/comunicados",
    icon: Megaphone,
  },
] as const

export function DashboardOverview({
  condominiumId,
}: {
  condominiumId: string
}) {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestSequence = useRef(0)

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    setLoading(true)
    setError(null)
    const [requests, reservations, announcements] = await Promise.allSettled([
      listRequests(condominiumId),
      listReservations(condominiumId),
      listAnnouncements(condominiumId),
    ])

    if (requestId !== requestSequence.current) return

    const failures = [requests, reservations, announcements].filter(
      (result) => result.status === "rejected"
    ).length
    if (failures === 3) {
      setOverview(null)
      setError("No se pudo cargar el resumen del condominio.")
      setLoading(false)
      return
    }

    const now = Date.now()

    setOverview({
      openRequests:
        requests.status === "fulfilled"
          ? requests.value.filter(
              (request) =>
                request.status === "new" || request.status === "in_progress"
            ).length
          : null,
      pendingReservations:
        reservations.status === "fulfilled"
          ? reservations.value.filter(
              ({ reservation }) => reservation.status === "pending"
            ).length
          : null,
      publishedAnnouncements:
        announcements.status === "fulfilled"
          ? announcements.value.filter(
              (announcement) =>
                announcement.status === "published" &&
                (!announcement.expiresAt ||
                  new Date(announcement.expiresAt).getTime() > now)
            ).length
          : null,
    })
    if (failures > 0) {
      setError("Algunos datos no se pudieron actualizar.")
    }
    setLoading(false)
  }, [condominiumId])

  useEffect(() => {
    void refresh()
    return () => {
      requestSequence.current += 1
    }
  }, [refresh])

  return (
    <section aria-labelledby="overview-title" className="grid gap-3">
      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="flex flex-row items-center justify-between gap-3 p-0">
            <div className="grid gap-0.5">
              <FrameTitle id="overview-title">Resumen operativo</FrameTitle>
              <FrameDescription>
                Estado actual de la actividad del condominio.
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
        </FramePanel>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {metricConfig.map(({ key, label, description, to, icon: Icon }) => {
            const value = overview?.[key]
            return (
              <Link
                key={key}
                to={to}
                className="group block rounded-(--frame-panel-radius) focus-visible:outline-2 focus-visible:outline-ring"
              >
                <FramePanel className="flex h-full flex-col justify-between gap-4 transition-colors group-hover:bg-muted/35">
                  <div className="flex items-center justify-between gap-3">
                    <IconTile variant="soft" size="sm" aria-hidden="true">
                      <Icon />
                    </IconTile>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                    />
                  </div>
                  <div className="grid gap-1">
                    <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums">
                      {loading && overview === null ? "…" : (value ?? "—")}
                    </span>
                    <FrameTitle className="mt-1">{label}</FrameTitle>
                    <FrameDescription>{description}</FrameDescription>
                  </div>
                </FramePanel>
              </Link>
            )
          })}
        </div>
        {error && (
          <FramePanel className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {error}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading}
            >
              Reintentar
            </Button>
          </FramePanel>
        )}
      </Frame>
    </section>
  )
}
