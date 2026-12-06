import { useEffect, useState } from "react"
import { Link } from "@tanstack/react-router"
import {
  Activity,
  ArrowUpCircle,
  CircleHelp,
  Info,
  Keyboard,
  LogOut,
  Monitor,
  Moon,
  Settings2,
  Sun,
} from "lucide-react"
import { authClient } from "@/api/auth-client"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import { useTheme } from "@/components/theme-provider"
import {
  getCondominiumSeats,
  type CondominiumPlanOption,
  type CondominiumSeatSummary,
} from "@/components/miembros/miembros-api"
import { Badge } from "@/components/reui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type AccountInfo = "shortcuts" | "about" | "usage" | null

export function AccountMenu({
  onOpenSettings,
  user,
  isPlatformAdmin = false,
}: {
  onOpenSettings: () => void
  user: { name: string; email: string }
  isPlatformAdmin?: boolean
}) {
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const { theme, setTheme } = useTheme()
  const [info, setInfo] = useState<AccountInfo>(null)
  const [planData, setPlanData] = useState<{
    seats: CondominiumSeatSummary
    plans: CondominiumPlanOption[]
  } | null>(null)
  const [planLoading, setPlanLoading] = useState(false)
  const { isMobile, state } = useSidebar()
  const compact = state === "collapsed" && !isMobile
  const displayName = user.name.trim() || user.email
  const initials = displayName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase())
    .join("")

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        !event.altKey &&
        event.key === ","
      ) {
        event.preventDefault()
        onOpenSettings()
      }
    }

    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [onOpenSettings])

  useEffect(() => {
    if (info !== "usage" || !activeCondominiumId) {
      setPlanData(null)
      return
    }
    let cancelled = false
    setPlanLoading(true)
    void getCondominiumSeats(activeCondominiumId)
      .then((result) => {
        if (!cancelled) setPlanData(result)
      })
      .catch(() => {
        if (!cancelled) setPlanData(null)
      })
      .finally(() => {
        if (!cancelled) setPlanLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [info, activeCondominiumId])

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label={
                compact ? `Menú de la cuenta: ${displayName}` : undefined
              }
              title={compact ? displayName : undefined}
              className={`flex max-w-full items-center gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-sidebar-accent ${compact ? "w-full justify-center" : "w-fit"}`}
            />
          }
        >
          <Avatar size="sm">
            <AvatarFallback>{initials || "K"}</AvatarFallback>
          </Avatar>
          <span
            className={
              compact ? "sr-only" : "max-w-40 truncate text-sm font-medium"
            }
          >
            {displayName}
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-68">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="grid gap-0.5 font-normal">
              <span className="truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings2 aria-hidden="true" />
              Configuración
              <DropdownMenuShortcut>Ctrl+Mayús+,</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setInfo("usage")}>
              <Activity aria-hidden="true" />
              Uso y asientos
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                {theme === "dark" ? (
                  <Moon aria-hidden="true" />
                ) : theme === "light" ? (
                  <Sun aria-hidden="true" />
                ) : (
                  <Monitor aria-hidden="true" />
                )}
                Apariencia
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup
                  value={theme}
                  onValueChange={(value) =>
                    setTheme(value as "light" | "dark" | "system")
                  }
                >
                  <DropdownMenuRadioItem value="system">
                    Sistema
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="light">
                    Claro
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    Oscuro
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <CircleHelp aria-hidden="true" />
                Ayuda
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setInfo("shortcuts")}>
                    <Keyboard aria-hidden="true" />
                    Atajos de teclado
                    <DropdownMenuShortcut>D</DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setInfo("about")}>
                    <Info aria-hidden="true" />
                    Acerca de Krommino
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setInfo("usage")}>
              <ArrowUpCircle aria-hidden="true" />
              Planes disponibles
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => {
                void authClient.signOut().then(() => {
                  window.location.assign("/iniciar-sesion")
                })
              }}
            >
              <LogOut aria-hidden="true" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={info !== null}
        onOpenChange={(open) => !open && setInfo(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {info === "shortcuts"
                ? "Atajos de teclado"
                : info === "usage"
                  ? "Uso del plan y asientos"
                  : "Krommmino"}
            </DialogTitle>
            <DialogDescription>
              {info === "shortcuts"
                ? "Accede rápidamente a las acciones de la aplicación."
                : info === "usage"
                  ? activeCondominium
                    ? `Resumen de asientos de ${activeCondominium.name}.`
                    : "Selecciona un condominio para consultar su consumo de asientos."
                  : "Krommmino reúne las herramientas para coordinar la operación de tu condominio."}
            </DialogDescription>
          </DialogHeader>
          {info === "shortcuts" ? (
            <dl className="grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt>Abrir configuración</dt>
                <dd>
                  <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                    Ctrl+Mayús+,
                  </kbd>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>Cambiar tema claro/oscuro</dt>
                <dd>
                  <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                    D
                  </kbd>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>Cerrar el menú o diálogo activo</dt>
                <dd>
                  <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                    Esc
                  </kbd>
                </dd>
              </div>
            </dl>
          ) : info === "usage" ? (
            <div className="grid gap-4 text-sm">
              {planLoading ? (
                <p className="text-muted-foreground">Cargando plan…</p>
              ) : planData ? (
                <>
                  <div className="grid gap-2.5 rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">
                        Plan {planData.seats.planName}
                      </span>
                      <Badge
                        variant={
                          planData.seats.isAtLimit
                            ? "warning-light"
                            : "secondary"
                        }
                        radius="full"
                      >
                        {planData.seats.seatLimit === null
                          ? `${planData.seats.usedSeats} / ∞ asientos`
                          : `${planData.seats.usedSeats} / ${planData.seats.seatLimit} asientos`}
                      </Badge>
                    </div>
                    <SeatUsageBar
                      usedSeats={planData.seats.usedSeats}
                      seatLimit={planData.seats.seatLimit}
                      activeMembers={planData.seats.activeMembers}
                      activeInvitations={planData.seats.activeInvitations}
                    />
                  </div>

                  <div className="grid gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Planes disponibles
                    </span>
                    <ul className="grid gap-1.5">
                      {planData.plans.map((plan) => (
                        <li
                          key={plan.id}
                          className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                        >
                          <span className="font-medium">{plan.name}</span>
                          <span className="text-muted-foreground">
                            {plan.maxSeats === null
                              ? "Ilimitado"
                              : `${plan.maxSeats} asientos`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">
                  No hay un condominio activo seleccionado.
                </p>
              )}

              {isPlatformAdmin && (
                <Button
                  size="sm"
                  render={
                    <Link to="/plataforma" onClick={() => setInfo(null)} />
                  }
                >
                  Administrar planes en Plataforma
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Solicitudes, reservas, estacionamientos, checklists y herramientas
              para la comunidad en un solo espacio.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
