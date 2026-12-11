import { useEffect, useState } from "react"
import { Link, useLocation } from "@tanstack/react-router"
import {
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Mail,
  Megaphone,
  ParkingSquare,
  Search,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react"
import { AccountMenu } from "@/components/app-shell/account-menu"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { listReservations } from "@/features/reservas/services/reservas-api"
import { listRequests } from "@/features/solicitudes/services/solicitudes-api"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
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
  onOpenSearch,
  onOpenSettings,
  user,
  isPlatformAdmin = false,
}: {
  onOpenSearch: () => void
  onOpenSettings: () => void
  user: { name: string; email: string }
  isPlatformAdmin?: boolean
}) {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [badges, setBadges] = useState<{
    openRequests: number
    pendingReservations: number
  }>({ openRequests: 0, pendingReservations: 0 })

  const canUseReservations =
    activeCondominium?.role === "owner" ||
    activeCondominium?.role === "manager" ||
    activeCondominium?.role === "resident"

  useEffect(() => {
    if (!activeCondominiumId) {
      setBadges({ openRequests: 0, pendingReservations: 0 })
      return
    }
    let cancelled = false
    void Promise.allSettled([
      listRequests(activeCondominiumId),
      canUseReservations
        ? listReservations(activeCondominiumId)
        : Promise.resolve([]),
    ]).then(([requestsResult, reservationsResult]) => {
      if (cancelled) return
      const openRequests =
        requestsResult.status === "fulfilled"
          ? requestsResult.value.filter(
              (item) => item.status === "new" || item.status === "in_progress"
            ).length
          : 0
      const pendingReservations =
        reservationsResult.status === "fulfilled"
          ? reservationsResult.value.filter(
              (item) => item.reservation.status === "pending"
            ).length
          : 0
      setBadges({ openRequests, pendingReservations })
    })
    return () => {
      cancelled = true
    }
  }, [activeCondominiumId, canUseReservations, pathname])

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

  function badgeForDestination(to: Destination) {
    if (to === "/solicitudes" && badges.openRequests > 0) {
      return badges.openRequests
    }
    if (to === "/reservas" && badges.pendingReservations > 0) {
      return badges.pendingReservations
    }
    return null
  }

  return (
    <>
      <SidebarHeader className="!h-12 !max-h-12 !min-h-12 gap-2 !p-0">
        <div className="flex h-full shrink-0 items-center justify-between px-3">
          <span className="truncate font-heading text-base font-medium group-data-[collapsible=icon]:hidden">
            Krommmino
          </span>
          <SidebarTrigger />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-1">
        <SidebarMenu className="px-2 pt-2">
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              variant="outline"
              tooltip="Buscar (Ctrl+K)"
              onClick={() => {
                closeMobileMenu()
                onOpenSearch()
              }}
              className="justify-between text-muted-foreground"
            >
              <span className="flex items-center gap-2 truncate">
                <Search aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:hidden">
                  Buscar…
                </span>
              </span>
              <KbdGroup className="group-data-[collapsible=icon]:hidden">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </KbdGroup>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {visibleGroups.map((group) => {
          const menuItems = (
            <SidebarMenu className="gap-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const active =
                  item.to === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.to)
                const badgeCount = badgeForDestination(item.to)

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
                      tooltip={
                        badgeCount
                          ? `${item.label} (${badgeCount})`
                          : item.label
                      }
                      className={badgeCount ? "pr-9" : undefined}
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {badgeCount !== null && (
                      <SidebarMenuBadge className="rounded-full bg-sidebar-accent px-1.5 text-[11px] font-medium text-sidebar-accent-foreground">
                        {badgeCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          )

          if (group.label === "Inicio") {
            return (
              <SidebarGroup key={group.label} className="py-1">
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarGroupContent>{menuItems}</SidebarGroupContent>
              </SidebarGroup>
            )
          }

          return (
            <Collapsible key={group.label} defaultOpen className="group/nav">
              <SidebarGroup className="py-1">
                <SidebarGroupLabel
                  render={
                    <CollapsibleTrigger
                      type="button"
                      className="group/trigger w-full cursor-pointer justify-between hover:text-sidebar-foreground"
                    />
                  }
                >
                  <span>{group.label}</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="ml-auto size-3.5 transition-transform duration-150 group-aria-expanded/trigger:rotate-90"
                  />
                </SidebarGroupLabel>
                <CollapsibleContent>
                  <SidebarGroupContent>{menuItems}</SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          )
        })}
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
