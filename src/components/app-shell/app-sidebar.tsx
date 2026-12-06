import { Link, useLocation } from "@tanstack/react-router"
import {
  CalendarDays,
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  Mail,
  Megaphone,
  ParkingSquare,
  ShieldCheck,
  UsersRound,
  Users,
  Building2,
} from "lucide-react"
import { AccountMenu } from "@/components/app-shell/account-menu"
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
  SidebarTrigger,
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
  | "/plataforma"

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

export function AppSidebar({
  onOpenSettings,
  user,
  isPlatformAdmin = false,
}: {
  onOpenSettings: () => void
  user: { name: string; email: string }
  isPlatformAdmin?: boolean
}) {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  const visibleGroups = isPlatformAdmin
    ? [
        ...groups,
        {
          label: "Plataforma",
          items: [
            {
              label: "Planes y asientos",
              to: "/plataforma" as Destination,
              icon: ShieldCheck,
            },
          ],
        },
      ]
    : groups

  function closeMobileMenu() {
    if (isMobile) setOpenMobile(false)
  }

  return (
    <>
      <SidebarHeader className="h-12 flex-row items-center justify-between">
        <span className="truncate font-heading text-base font-medium group-data-[collapsible=icon]:hidden">
          Krommmino
        </span>
        <SidebarTrigger />
      </SidebarHeader>

      <SidebarContent className="gap-1">
        {visibleGroups.map((group) => (
          <SidebarGroup key={group.label} className="py-1">
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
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
                        tooltip={item.label}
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

      <SidebarFooter className="px-3 py-2 group-data-[collapsible=icon]:px-2">
        <AccountMenu
          onOpenSettings={onOpenSettings}
          user={user}
          isPlatformAdmin={isPlatformAdmin}
        />
      </SidebarFooter>
    </>
  )
}
