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

  const activeCondominiumName =
    condominiums.find((c) => c.id === activeCondominiumId)?.name ??
    condominiums.at(0)?.name ??
    "Seleccionar condominio"

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="min-w-0">
          {condominiums.length > 1 ? (
            <Select
              value={activeCondominiumId ?? ""}
              onValueChange={(value) => {
                if (value) selectCondominium(String(value))
              }}
            >
              <SelectTrigger
                size="sm"
                className="-mx-1.5 h-7 w-auto max-w-44 shrink-0 gap-1 rounded-md border-0 bg-transparent px-1.5 py-0 font-normal text-muted-foreground shadow-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 sm:max-w-64 dark:bg-transparent dark:hover:bg-accent"
                aria-label="Seleccionar condominio"
              >
                <SelectValue>
                  {(value) => (
                    <span className="truncate">
                      {condominiums.find((c) => c.id === value)?.name ??
                        "Seleccionar condominio"}
                    </span>
                  )}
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
          ) : condominiums.length === 1 ? (
            <BreadcrumbPage className="max-w-44 truncate text-muted-foreground sm:max-w-64">
              {activeCondominiumName}
            </BreadcrumbPage>
          ) : (
            <BreadcrumbPage className="max-w-44 truncate text-muted-foreground sm:max-w-64">
              {isLoading ? "Cargando…" : (error ?? "Sin condominio")}
            </BreadcrumbPage>
          )}
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage className="truncate">{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
