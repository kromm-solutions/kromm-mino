import { useLocation } from "@tanstack/react-router"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"

const pageNames: Record<string, string> = {
  "/": "Panel",
  "/solicitudes": "Solicitudes",
  "/reservas": "Reservas",
  "/estacionamientos": "Estacionamientos",
  "/checklists": "Checklists",
  "/comunicados": "Comunicados",
  "/comites": "Comités",
  "/mensajeria": "Mensajería",
  "/filiales": "Filiales",
  "/miembros": "Miembros",
  "/configuracion": "Configuración",
}

export function AppHeader() {
  const { pathname } = useLocation()
  const title = pageNames[pathname] ?? "Panel"

  return (
    <div className="pointer-events-auto flex min-w-0 items-center gap-3 pl-3">
      <Separator orientation="vertical" className="h-4" />
      <Breadcrumb>
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}
