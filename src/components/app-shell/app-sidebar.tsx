import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import {
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Mail,
  Megaphone,
  ParkingSquare,
  Settings2,
  UsersRound,
  Users,
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

type Destination =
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
  | "/configuracion"

const groups = [
  {
    label: "Inicio",
    items: [{ label: "Panel", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "Operación",
    items: [
      { label: "Solicitudes", to: "/solicitudes", icon: ClipboardList },
      { label: "Reservas", to: "/reservas", icon: CalendarDays },
      {
        label: "Estacionamientos",
        to: "/estacionamientos",
        icon: ParkingSquare,
      },
      { label: "Checklists", to: "/checklists", icon: CheckSquare },
    ],
  },
  {
    label: "Comunidad",
    items: [
      { label: "Comunicados", to: "/comunicados", icon: Megaphone },
      { label: "Comités", to: "/comites", icon: UsersRound },
      { label: "Mensajería", to: "/mensajeria", icon: Mail },
    ],
  },
  {
    label: "Administración",
    items: [
      { label: "Filiales", to: "/filiales", icon: Building2 },
      { label: "Miembros", to: "/miembros", icon: Users },
      { label: "Configuración", to: "/configuracion", icon: Settings2 },
    ],
  },
] satisfies Array<{
  label: string
  items: Array<{
    label: string
    to: Destination
    icon: typeof LayoutDashboard
  }>
}>

export function AppSidebar() {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  const navigate = useNavigate()

  function closeMobileMenu() {
    if (isMobile) setOpenMobile(false)
  }

  function goTo(destination: Destination) {
    closeMobileMenu()
    void navigate({ to: destination })
  }

  return (
    <>
      <SidebarHeader className="gap-4 px-3 py-3">
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="flex items-center gap-2.5 px-2 py-1 text-sm font-semibold tracking-tight text-sidebar-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Building2 aria-hidden="true" className="size-4" />
          </span>
          <span>Krommmino</span>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex min-w-0 items-center gap-2 rounded-md border border-sidebar-border bg-sidebar p-2 text-left transition-colors hover:bg-sidebar-accent"
              />
            }
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sidebar-accent-foreground">
              <Building2 aria-hidden="true" className="size-4" />
            </span>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate text-sm font-medium">
                Condominio Mirador
              </span>
              <span className="truncate text-xs text-muted-foreground">
                Datos de demostración
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Condominio activo</DropdownMenuLabel>
              <DropdownMenuItem disabled>
                <Building2 aria-hidden="true" />
                Condominio Mirador
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>

      <SidebarContent className="gap-1 px-2 py-2">
        {groups.map((group) => (
          <SidebarGroup key={group.label} className="py-1">
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active =
                    item.to === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.to)

                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        render={
                          <Link
                            to={item.to}
                            onClick={closeMobileMenu}
                            aria-current={active ? "page" : undefined}
                          />
                        }
                        isActive={active}
                      >
                        <Icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="px-3 py-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex w-fit max-w-full items-center gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-sidebar-accent"
              />
            }
          >
            <Avatar size="sm">
              <AvatarFallback>CD</AvatarFallback>
            </Avatar>
            <span className="max-w-40 truncate text-sm font-medium">
              Cuenta Demo
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="grid gap-0.5 font-normal">
                <span className="text-sm font-medium text-foreground">
                  Cuenta Demo
                </span>
                <span className="text-xs text-muted-foreground">
                  demo@krommmino.test
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => goTo("/configuracion")}>
                <Settings2 aria-hidden="true" />
                Configuración
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </>
  )
}
