import {
  CircleAlert,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Committee } from "./comites-api"

export function CommitteeDirectory({
  committees,
  total,
  loading,
  error,
  query,
  canCreate,
  onQueryChange,
  onRefresh,
  onCreate,
  onSelect,
}: {
  committees: Committee[]
  total: number
  loading: boolean
  error: string | null
  query: string
  canCreate: boolean
  onQueryChange: (query: string) => void
  onRefresh: () => void
  onCreate: () => void
  onSelect: (committee: Committee) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
          <div className="grid gap-0.5">
            <FrameTitle>Comités del condominio</FrameTitle>
            <FrameDescription>
              {loading
                ? "Actualizando listado…"
                : `${committees.length} de ${total} comités`}
            </FrameDescription>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(event) => onQueryChange(event.currentTarget.value)}
                placeholder="Buscar comités"
                aria-label="Buscar comités"
                className="pl-8"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Actualizar comités"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw
                aria-hidden="true"
                className={loading ? "animate-spin" : undefined}
              />
            </Button>
          </div>
        </FrameHeader>
      </FramePanel>
      <FramePanel className="p-0">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-destructive"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {error}
            <Button
              variant="outline"
              size="sm"
              className="ml-auto"
              onClick={onRefresh}
            >
              Reintentar
            </Button>
          </div>
        )}
        {loading && total === 0 ? (
          <div
            role="status"
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando comités…
          </div>
        ) : committees.length === 0 ? (
          <div className="grid justify-items-start gap-3 p-5">
            <p className="text-sm font-medium">
              {query
                ? "No hay comités que coincidan con la búsqueda."
                : "Todavía no hay comités."}
            </p>
            <p className="text-sm text-muted-foreground">
              {query
                ? "Prueba con otro nombre."
                : canCreate
                  ? "Crea un comité y agrega a sus propietarios."
                  : "Necesitas al menos un propietario vigente de unidad para crear un comité."}
            </p>
            {!query && canCreate && (
              <Button onClick={onCreate}>
                <Plus aria-hidden="true" />
                Crear comité
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y">
            {committees.map((committee) => (
              <button
                key={committee.id}
                type="button"
                onClick={() => onSelect(committee)}
                className="flex w-full flex-wrap items-center gap-3 px-4 py-4 text-left transition-colors outline-none hover:bg-muted/40 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <IconTile variant="soft" size="sm" aria-hidden="true">
                  <Users />
                </IconTile>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate text-sm font-medium">
                    {committee.name}
                  </span>
                  <span className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {committee.administrativeReports && (
                      <span>Informes administrativos</span>
                    )}
                    {committee.financialReports && (
                      <span>Informes financieros</span>
                    )}
                    <span>
                      Creado{" "}
                      {new Date(committee.createdAt).toLocaleDateString(
                        "es-CR"
                      )}
                    </span>
                  </span>
                </span>
                <Badge
                  variant={
                    committee.status === "active"
                      ? "success-light"
                      : "secondary"
                  }
                  radius="full"
                >
                  {committee.status === "active" ? "Activo" : "Archivado"}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
