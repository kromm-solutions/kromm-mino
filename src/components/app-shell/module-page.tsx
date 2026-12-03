import { Link } from "@tanstack/react-router"
import {
  ArrowLeft,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Mail,
  Megaphone,
  ParkingSquare,
  Settings2,
  Users,
  UsersRound,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const moduleDetails = {
  solicitudes: {
    title: "Solicitudes",
    description: "Consulta y atiende solicitudes del condominio.",
    icon: ClipboardList,
  },
  reservas: {
    title: "Reservas",
    description: "Administra espacios comunes y reservaciones.",
    icon: CalendarDays,
  },
  estacionamientos: {
    title: "Estacionamientos",
    description: "Consulta espacios y asignaciones vigentes.",
    icon: ParkingSquare,
  },
  checklists: {
    title: "Checklists",
    description: "Organiza listas operativas y ejecuciones.",
    icon: CheckSquare,
  },
  comunicados: {
    title: "Comunicados",
    description: "Prepara y publica avisos para la comunidad.",
    icon: Megaphone,
  },
  comites: {
    title: "Comités",
    description: "Administra integrantes y permisos de reportes.",
    icon: UsersRound,
  },
  mensajeria: {
    title: "Mensajería",
    description: "Prepara listas y comunicaciones por correo.",
    icon: Mail,
  },
  filiales: {
    title: "Filiales",
    description: "Mantén códigos, áreas y coeficientes al día.",
    icon: Users,
  },
  miembros: {
    title: "Miembros",
    description: "Administra integrantes y sus accesos.",
    icon: UsersRound,
  },
  configuracion: {
    title: "Configuración",
    description: "Ajusta las opciones del condominio.",
    icon: Settings2,
  },
} as const

export type ModuleSlug = keyof typeof moduleDetails

export function ModulePage({ section }: { section: ModuleSlug }) {
  const module = moduleDetails[section]
  const Icon = module.icon

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {module.title}
        </h1>
        <p className="text-sm text-muted-foreground">{module.description}</p>
      </header>

      <Card size="sm" className="max-w-2xl">
        <CardHeader className="gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <CardTitle>Vista en preparación</CardTitle>
          <CardDescription>
            La navegación ya está lista. Esta pantalla se conectará a los datos
            y acciones del módulo en la siguiente etapa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" render={<Link to="/" />}>
            <ArrowLeft aria-hidden="true" />
            Volver al panel
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
