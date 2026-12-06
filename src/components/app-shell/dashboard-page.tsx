import { Link } from "@tanstack/react-router"
import { CalendarDays, ClipboardList } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { CondominiumSetup } from "@/components/app-shell/condominium-setup"
import { DashboardOverview } from "@/components/app-shell/dashboard-overview"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"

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

  const canManageSeats =
    activeCondominium.role === "owner" || activeCondominium.role === "manager"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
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
            Resumen operativo y bandejas activas del condominio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" render={<Link to="/reservas" />}>
            <CalendarDays aria-hidden="true" />
            Reservas
          </Button>
          <Button render={<Link to="/solicitudes" />}>
            <ClipboardList aria-hidden="true" />
            Solicitudes
          </Button>
        </div>
      </header>

      <DashboardOverview
        condominiumId={activeCondominium.id}
        canManageSeats={canManageSeats}
      />
    </div>
  )
}
