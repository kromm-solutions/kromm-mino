import {
  CircleAlert,
  FileUp,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Filial } from "./filiales-api"

export function FilialDirectory({
  filiales,
  filteredFiliales,
  loading,
  error,
  query,
  canManage,
  onQueryChange,
  onRefresh,
  onCreate,
  onImport,
  onEdit,
}: {
  filiales: Filial[]
  filteredFiliales: Filial[]
  loading: boolean
  error: string | null
  query: string
  canManage: boolean
  onQueryChange: (query: string) => void
  onRefresh: () => void
  onCreate: () => void
  onImport: () => void
  onEdit: (filial: Filial) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="flex flex-wrap items-center justify-between gap-3 p-0">
          <div className="grid gap-0.5">
            <FrameTitle>Unidades residenciales</FrameTitle>
            <FrameDescription>
              {loading
                ? "Actualizando listado…"
                : `${filteredFiliales.length} de ${filiales.length} filiales`}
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
                placeholder="Buscar por código o edificio"
                aria-label="Buscar filiales"
                className="pl-8"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Actualizar filiales"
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
        {error ? (
          <div className="grid justify-items-start gap-3 p-5" role="alert">
            <p className="flex items-center gap-2 text-sm text-destructive">
              <CircleAlert aria-hidden="true" className="size-4" />
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        ) : loading && filiales.length === 0 ? (
          <div
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
            role="status"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando filiales…
          </div>
        ) : filteredFiliales.length === 0 ? (
          <div className="grid justify-items-start gap-3 p-5">
            <p className="text-sm font-medium">
              {query
                ? "No hay filiales que coincidan con la búsqueda."
                : "Todavía no hay filiales registradas."}
            </p>
            <p className="text-sm text-muted-foreground">
              {query
                ? "Prueba otro código, número o edificio."
                : "Crea la primera filial o carga un reporte XLSX para empezar."}
            </p>
            {!query && canManage && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={onCreate}>
                  <Plus aria-hidden="true" />
                  Nueva filial
                </Button>
                <Button variant="outline" onClick={onImport}>
                  <FileUp aria-hidden="true" />
                  Importar XLSX
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div role="table" aria-label="Filiales del condominio">
            <div role="rowgroup">
              <div
                role="row"
                className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground max-sm:hidden"
              >
                <span role="columnheader">Código / ubicación</span>
                <span role="columnheader">Área</span>
                <span role="columnheader">Coeficiente</span>
                <span role="columnheader">Estado</span>
                <span role="columnheader" className="sr-only">
                  Acciones
                </span>
              </div>
            </div>
            <div role="rowgroup">
              {filteredFiliales.map((filial) => (
                <div
                  key={filial.id}
                  role="row"
                  className="grid grid-cols-2 gap-x-4 gap-y-2 border-b px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
                >
                  <div role="cell" className="min-w-0">
                    <span className="block truncate font-medium">
                      {filial.code}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {filial.building} · {filial.number}
                      {filial.floor === null ? "" : ` · Piso ${filial.floor}`}
                    </span>
                  </div>
                  <div role="cell" className="grid gap-0.5 sm:block">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      Área
                    </span>
                    <span className="tabular-nums">
                      {Number(filial.area).toLocaleString("es-CR", {
                        maximumFractionDigits: 2,
                      })}{" "}
                      m²
                    </span>
                  </div>
                  <div role="cell" className="grid gap-0.5 sm:block">
                    <span className="text-xs text-muted-foreground sm:hidden">
                      Coeficiente
                    </span>
                    <span className="tabular-nums">
                      {Number(filial.coefficient).toLocaleString("es-CR", {
                        maximumFractionDigits: 4,
                      })}
                      %
                    </span>
                  </div>
                  <div
                    role="cell"
                    className="flex items-center gap-1.5 text-xs sm:text-sm"
                  >
                    <span
                      className={
                        filial.status === "active"
                          ? "size-1.5 rounded-full bg-emerald-600"
                          : "size-1.5 rounded-full bg-muted-foreground"
                      }
                      aria-hidden="true"
                    />
                    {filial.status === "active" ? "Activa" : "Inactiva"}
                  </div>
                  <div
                    role="cell"
                    className="col-span-2 flex justify-end sm:col-span-1"
                  >
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Editar filial ${filial.code}`}
                        onClick={() => onEdit(filial)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
