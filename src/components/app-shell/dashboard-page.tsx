import { Link } from "@tanstack/react-router"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { CondominiumSetup } from "@/components/app-shell/condominium-setup"
import { DashboardOverview } from "@/components/app-shell/dashboard-overview"
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Mail,
  Megaphone,
  ParkingSquare,
  Users,
  UsersRound,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

const shortcuts = [
  {
    title: "Solicitudes",
    description: "Revisa y da seguimiento a casos del condominio.",
    to: "/solicitudes",
    icon: ClipboardList,
  },
  {
    title: "Reservas",
    description: "Administra espacios comunes y reservaciones.",
    to: "/reservas",
    icon: CalendarDays,
  },
  {
    title: "Estacionamientos",
    description: "Consulta y administra los espacios de estacionamiento.",
    to: "/estacionamientos",
    icon: ParkingSquare,
  },
  {
    title: "Checklists",
    description: "Organiza y consulta las listas de operación.",
    to: "/checklists",
    icon: CheckSquare,
  },
  {
    title: "Comunicados",
    description: "Publica avisos importantes para la comunidad.",
    to: "/comunicados",
    icon: Megaphone,
  },
  {
    title: "Comités",
    description: "Consulta los comités de la comunidad.",
    to: "/comites",
    icon: UsersRound,
  },
  {
    title: "Mensajería",
    description: "Administra las herramientas de mensajería.",
    to: "/mensajeria",
    icon: Mail,
  },
  {
    title: "Filiales",
    description: "Revisa códigos, áreas y coeficientes.",
    to: "/filiales",
    icon: Building2,
  },
  {
    title: "Miembros",
    description: "Consulta y administra los miembros del condominio.",
    to: "/miembros",
    icon: Users,
  },
] as const

const roleLabels = {
  owner: "Propietario",
  manager: "Administrador",
  finance: "Finanzas",
  security: "Seguridad",
  resident: "Residente",
} as const

export function DashboardPage() {
  const { activeCondominium, isLoading, error, refreshCondominiums } =
    useCondominium()

  if (isLoading) {
    return (
      <div className="mx-auto flex min-h-64 w-full max-w-6xl items-center p-4 text-sm text-muted-foreground sm:p-6 lg:p-8">
        Cargando tus espacios de trabajo…
      </div>
    )
  }

  if (!activeCondominium) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-col gap-0.5">
          <h1 className="text-2xl font-semibold tracking-tight">Panel</h1>
          <p className="text-sm text-muted-foreground">
            {error ?? "Tu espacio de trabajo empieza aquí."}
          </p>
        </header>
        {error ? (
          <div className="grid justify-items-start gap-3 rounded-xl border p-4">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button
              variant="outline"
              onClick={() => void refreshCondominiums()}
            >
              Volver a cargar
            </Button>
          </div>
        ) : (
          <CondominiumSetup />
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {activeCondominium.name}
            </h1>
            <Badge variant="secondary" radius="full">
              {roleLabels[activeCondominium.role]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Centro operativo diario del condominio.
          </p>
        </div>
      </header>

      <DashboardOverview condominiumId={activeCondominium.id} />

      <section
        aria-labelledby="shortcuts-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-0.5">
          <h2
            id="shortcuts-title"
            className="text-base font-semibold tracking-tight"
          >
            Áreas operativas
          </h2>
          <p className="text-sm text-muted-foreground">
            Accede directamente a cada módulo del condominio.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon
            return (
              <Link
                key={shortcut.to}
                to={shortcut.to}
                className="group block h-full rounded-(--frame-radius) focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Frame spacing="sm" className="h-full transition-colors">
                  <FramePanel className="flex h-full flex-col gap-4 transition-colors group-hover:bg-muted/35">
                    <div className="flex items-start justify-between gap-3">
                      <IconTile
                        variant="frame"
                        size="default"
                        aria-hidden="true"
                      >
                        <Icon />
                      </IconTile>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                      />
                    </div>
                    <div className="grid gap-1">
                      <FrameTitle>{shortcut.title}</FrameTitle>
                      <FrameDescription>
                        {shortcut.description}
                      </FrameDescription>
                    </div>
                  </FramePanel>
                </Frame>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
