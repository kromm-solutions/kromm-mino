import { useLocation } from "@tanstack/react-router"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"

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
    <div className="flex min-w-0 items-center">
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
