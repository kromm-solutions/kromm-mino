import { useEffect } from "react"
import { useLocation, useNavigate } from "@tanstack/react-router"
import {
  Building2,
  CalendarDays,
  Check,
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  Mail,
  Megaphone,
  Monitor,
  Moon,
  ParkingSquare,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  UsersRound,
} from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { useTheme } from "@/components/theme-provider"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

type RouteCommand = {
  label: string
  to:
    | "/"
    | "/solicitudes"
    | "/reservas"
    | "/estacionamientos"
    | "/checklists"
    | "/comunicados"
    | "/comites"
    | "/mensajeria"
    | "/filiales"
    | "/miembros"
    | "/plataforma"
  icon: typeof LayoutDashboard
  keywords: string[]
  group: string
}

const routeCommands: RouteCommand[] = [
  {
    label: "Panel",
    to: "/",
    icon: LayoutDashboard,
    keywords: ["inicio", "resumen", "dashboard", "indicadores", "kpi"],
    group: "Inicio",
  },
  {
    label: "Solicitudes",
    to: "/solicitudes",
    icon: ClipboardList,
    keywords: ["mantenimiento", "tickets", "reportes", "incidencias", "casos"],
    group: "Operación",
  },
  {
    label: "Reservas",
    to: "/reservas",
    icon: CalendarDays,
    keywords: ["areas comunes", "calendario", "espacios", "agenda"],
    group: "Operación",
  },
  {
    label: "Estacionamientos",
    to: "/estacionamientos",
    icon: ParkingSquare,
    keywords: ["parqueos", "vehiculos", "visitantes", "espacios"],
    group: "Operación",
  },
  {
    label: "Checklists",
    to: "/checklists",
    icon: CheckSquare,
    keywords: ["inspecciones", "rondas", "tareas", "supervision"],
    group: "Operación",
  },
  {
    label: "Comunicados",
    to: "/comunicados",
    icon: Megaphone,
    keywords: ["avisos", "noticias", "anuncios"],
    group: "Comunidad",
  },
  {
    label: "Comités",
    to: "/comites",
    icon: UsersRound,
    keywords: ["junta", "comisiones", "administracion"],
    group: "Comunidad",
  },
  {
    label: "Mensajería",
    to: "/mensajeria",
    icon: Mail,
    keywords: ["correos", "campanas", "email", "plantillas"],
    group: "Comunidad",
  },
  {
    label: "Filiales",
    to: "/filiales",
    icon: Building2,
    keywords: ["unidades", "casas", "apartamentos", "coeficiente"],
    group: "Administración",
  },
  {
    label: "Miembros",
    to: "/miembros",
    icon: Users,
    keywords: ["usuarios", "equipo", "residentes", "invitaciones", "asientos"],
    group: "Administración",
  },
]

const roleLabels = {
  owner: "Propietario",
  manager: "Administrador",
  finance: "Finanzas",
  security: "Seguridad",
  resident: "Residente",
} as const

export function CommandPalette({
  open,
  onOpenChange,
  onOpenSettings,
  isPlatformAdmin = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenSettings: () => void
  isPlatformAdmin?: boolean
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { condominiums, activeCondominiumId, selectCondominium } =
    useCondominium()
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        onOpenChange(!open)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onOpenChange, open])

  const allRoutes: RouteCommand[] = isPlatformAdmin
    ? [
        ...routeCommands,
        {
          label: "Planes y asientos",
          to: "/plataforma",
          icon: ShieldCheck,
          keywords: ["plataforma", "suscripciones", "cuentas", "limites"],
          group: "Plataforma",
        },
      ]
    : routeCommands

  function navigateTo(to: RouteCommand["to"]) {
    onOpenChange(false)
    void navigate({ to })
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Buscador rápido de Krommmino"
      description="Navega entre módulos, cambia de condominio o ejecuta acciones rápidas."
    >
      <Command>
        <CommandInput placeholder="Buscar módulo, condominio o acción…" />
        <CommandList className="max-h-96">
          <CommandEmpty>Sin resultados para tu búsqueda.</CommandEmpty>

          <CommandGroup heading="Navegación">
            {allRoutes.map((route) => {
              const Icon = route.icon
              const isCurrent =
                route.to === "/"
                  ? pathname === "/"
                  : pathname.startsWith(route.to)
              return (
                <CommandItem
                  key={route.to}
                  value={`${route.label} ${route.group} ${route.keywords.join(" ")}`}
                  keywords={route.keywords}
                  data-checked={isCurrent}
                  onSelect={() => navigateTo(route.to)}
                >
                  <Icon className="text-muted-foreground" aria-hidden="true" />
                  <span>{route.label}</span>
                  <CommandShortcut>
                    {isCurrent ? "Actual" : route.group}
                  </CommandShortcut>
                </CommandItem>
              )
            })}
          </CommandGroup>

          {condominiums.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Condominios">
                {condominiums.map((condominium) => {
                  const isCurrent = condominium.id === activeCondominiumId
                  return (
                    <CommandItem
                      key={condominium.id}
                      value={`condominio ${condominium.name} ${roleLabels[condominium.role]}`}
                      data-checked={isCurrent}
                      onSelect={() => {
                        selectCondominium(condominium.id)
                        onOpenChange(false)
                      }}
                    >
                      <Building2
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate">{condominium.name}</span>
                      <CommandShortcut>
                        {isCurrent
                          ? `Activo · ${roleLabels[condominium.role]}`
                          : roleLabels[condominium.role]}
                      </CommandShortcut>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </>
          )}

          <CommandSeparator />
          <CommandGroup heading="Preferencias">
            <CommandItem
              value="Configuración del espacio ajustes perfil condominio"
              onSelect={() => {
                onOpenChange(false)
                onOpenSettings()
              }}
            >
              <Settings className="text-muted-foreground" aria-hidden="true" />
              <span>Configuración del espacio</span>
            </CommandItem>
            <CommandItem
              value="Tema claro apariencia luz"
              onSelect={() => {
                setTheme("light")
                onOpenChange(false)
              }}
            >
              <Sun className="text-muted-foreground" aria-hidden="true" />
              <span>Usar tema claro</span>
              {theme === "light" && (
                <Check className="ml-auto size-4" aria-hidden="true" />
              )}
            </CommandItem>
            <CommandItem
              value="Tema oscuro apariencia noche"
              onSelect={() => {
                setTheme("dark")
                onOpenChange(false)
              }}
            >
              <Moon className="text-muted-foreground" aria-hidden="true" />
              <span>Usar tema oscuro</span>
              {theme === "dark" && (
                <Check className="ml-auto size-4" aria-hidden="true" />
              )}
            </CommandItem>
            <CommandItem
              value="Tema del sistema automatico"
              onSelect={() => {
                setTheme("system")
                onOpenChange(false)
              }}
            >
              <Monitor className="text-muted-foreground" aria-hidden="true" />
              <span>Seguir tema del sistema</span>
              {theme === "system" && (
                <Check className="ml-auto size-4" aria-hidden="true" />
              )}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
