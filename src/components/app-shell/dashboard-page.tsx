import { Link } from "@tanstack/react-router"
import {
  ArrowRight,
  Building2,
  ClipboardList,
  Megaphone,
  CalendarDays,
} from "lucide-react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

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
    title: "Comunicados",
    description: "Publica avisos importantes para la comunidad.",
    to: "/comunicados",
    icon: Megaphone,
  },
  {
    title: "Filiales",
    description: "Revisa códigos, áreas y coeficientes.",
    to: "/filiales",
    icon: Building2,
  },
] as const

export function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Panel</h1>
        <p className="text-sm text-muted-foreground">
          Tu espacio de trabajo para la operación diaria.
        </p>
      </header>

      <section
        aria-labelledby="shortcuts-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-0.5">
          <h2
            id="shortcuts-title"
            className="text-base font-semibold tracking-tight"
          >
            Accesos rápidos
          </h2>
          <p className="text-sm text-muted-foreground">
            Abre las áreas que usas con más frecuencia.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon
            return (
              <Card key={shortcut.to} size="sm">
                <CardHeader className="grid grid-cols-[1fr_auto] gap-3">
                  <span className="flex size-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <CardAction>
                    <Link
                      to={shortcut.to}
                      aria-label={`Abrir ${shortcut.title}`}
                      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </CardAction>
                  <CardTitle>{shortcut.title}</CardTitle>
                  <CardDescription className="col-span-2">
                    {shortcut.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    to={shortcut.to}
                    className="text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-muted-foreground hover:underline"
                  >
                    Abrir área
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
