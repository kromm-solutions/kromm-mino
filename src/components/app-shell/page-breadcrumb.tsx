import { useLocation } from "@tanstack/react-router"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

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
  "/plataforma": "Planes y asientos",
  "/configuracion": "Configuración",
}

export function PageBreadcrumb() {
  const { pathname } = useLocation()
  const {
    condominiums,
    activeCondominiumId,
    isLoading,
    error,
    selectCondominium,
  } = useCondominium()
  const title = pageNames[pathname] ?? "Panel"

  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem>
          {condominiums.length > 0 ? (
            <Select
              value={activeCondominiumId ?? ""}
              onValueChange={(value) => {
                if (value) selectCondominium(String(value))
              }}
            >
              <SelectTrigger
                size="sm"
                className="h-auto w-auto min-w-max shrink-0 gap-1 border-0 bg-transparent px-0 py-0 font-normal shadow-none focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent"
                aria-label="Seleccionar condominio"
              >
                <SelectValue>
                  {(value) =>
                    condominiums.find((c) => c.id === value)?.name ??
                    "Seleccionar condominio"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent
                align="start"
                className="w-max min-w-(--anchor-width)"
              >
                {condominiums.map((condominium) => (
                  <SelectItem key={condominium.id} value={condominium.id}>
                    {condominium.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <BreadcrumbPage className="text-muted-foreground">
              {isLoading ? "Cargando…" : (error ?? "Sin condominio")}
            </BreadcrumbPage>
          )}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
