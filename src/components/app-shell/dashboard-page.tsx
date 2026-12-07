import { useState } from "react"
import { Link } from "@tanstack/react-router"
import {
  Building2,
  CalendarDays,
  ClipboardList,
  SlidersHorizontal,
} from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { CondominiumSetup } from "@/components/app-shell/condominium-setup"
import { DashboardOverview } from "@/components/app-shell/dashboard-overview"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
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
  const [customizeOpen, setCustomizeOpen] = useState(false)

  if (isLoading) {
    return (
      <PageLayout>
        <PageLoading>Cargando tus espacios de trabajo…</PageLoading>
      </PageLayout>
    )
  }

  if (!activeCondominium) {
    return (
      <PageLayout>
        <PageHeader>
          <PageHeaderContent>
            <PageHeaderTitle>Panel</PageHeaderTitle>
            <PageHeaderDescription>
              {error ?? "Tu espacio de trabajo empieza aquí."}
            </PageHeaderDescription>
          </PageHeaderContent>
        </PageHeader>
        {error ? (
          <div className="grid justify-items-start gap-3">
            <PageNotice role="alert">{error}</PageNotice>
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
      </PageLayout>
    )
  }

  const canManageSeats =
    activeCondominium.role === "owner" || activeCondominium.role === "manager"

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <div className="flex flex-wrap items-center gap-2.5">
            <PageHeaderTitle className="flex items-center gap-2">
              <Building2
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              {activeCondominium.name}
            </PageHeaderTitle>
            <Badge variant="secondary" radius="full">
              {roleLabels[activeCondominium.role]}
            </Badge>
          </div>
          <PageHeaderDescription>
            Centro operativo, métricas de demanda y agenda del condominio.
          </PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button variant="outline" onClick={() => setCustomizeOpen(true)}>
            <SlidersHorizontal aria-hidden="true" />
            Personalizar
          </Button>
          <Button variant="outline" render={<Link to="/reservas" />}>
            <CalendarDays aria-hidden="true" />
            Reservas
          </Button>
          <Button render={<Link to="/solicitudes" />}>
            <ClipboardList aria-hidden="true" />
            Solicitudes
          </Button>
        </PageHeaderActions>
      </PageHeader>

      <DashboardOverview
        condominiumId={activeCondominium.id}
        role={activeCondominium.role}
        canManageSeats={canManageSeats}
        customizeOpen={customizeOpen}
        onCustomizeOpenChange={setCustomizeOpen}
      />
    </PageLayout>
  )
}
