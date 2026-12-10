import { useMemo, useState } from "react"
import { useTable } from "@tanstack/react-table"
import {
  Building2,
  CircleAlert,
  Columns3,
  FileUp,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  DataGrid,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility"
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import {
  createFilterQuery,
  Filters,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters"
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import {
  filterLabelsEs,
  filterOperatorLabelsEs,
  matchesFilterQuery,
} from "@/lib/reui-filters-es"
import type { Filial } from "../services/filiales-api"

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
  const [filterQuery, setFilterQuery] = useState<FilterQuery>(() =>
    createFilterQuery()
  )

  const buildingOptions = useMemo(
    () =>
      [...new Set(filiales.map((entry) => entry.building))]
        .sort((a, b) => a.localeCompare(b, "es"))
        .map((building) => ({ value: building, label: building })),
    [filiales]
  )

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        id: "status",
        label: "Estado",
        type: "select",
        options: [
          { value: "active", label: "Activa" },
          { value: "inactive", label: "Inactiva" },
        ],
      },
      {
        id: "building",
        label: "Edificio",
        type: "select",
        options: buildingOptions,
      },
    ],
    [buildingOptions]
  )

  const visibleFiliales = useMemo(
    () =>
      filteredFiliales.filter((item) =>
        matchesFilterQuery(item, filterQuery, {
          status: (entry) => entry.status,
          building: (entry) => entry.building,
        })
      ),
    [filterQuery, filteredFiliales]
  )

  const maxCoefficient = useMemo(
    () =>
      Math.max(
        0.0001,
        ...filiales.map((entry) => Number(entry.coefficient) || 0)
      ),
    [filiales]
  )

  const columns = useMemo(
    () =>
      [
        {
          accessorKey: "code",
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Filial" />
          ),
          meta: { headerTitle: "Filial" },
          cell: ({ row }: any) => {
            const filial = row.original as Filial
            return (
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {filial.code}
                </p>
                <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  <Building2 className="size-3 shrink-0" aria-hidden="true" />
                  <span>
                    {filial.building} · {filial.number}
                    {filial.floor === null ? "" : ` · Piso ${filial.floor}`}
                  </span>
                </p>
              </div>
            )
          },
        },
        {
          id: "areaNumeric",
          accessorFn: (row: Filial) => Number(row.area) || 0,
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Área" />
          ),
          meta: { headerTitle: "Área" },
          cell: ({ row }: any) => {
            const filial = row.original as Filial
            return (
              <span className="text-sm tabular-nums">
                {Number(filial.area).toLocaleString("es-CR", {
                  maximumFractionDigits: 2,
                })}{" "}
                m²
              </span>
            )
          },
        },
        {
          id: "coefficientNumeric",
          accessorFn: (row: Filial) => Number(row.coefficient) || 0,
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Coeficiente" />
          ),
          meta: { headerTitle: "Coeficiente" },
          cell: ({ row }: any) => {
            const filial = row.original as Filial
            const value = Number(filial.coefficient) || 0
            const relativePercent = Math.min(
              100,
              Math.round((value / maxCoefficient) * 100)
            )
            return (
              <div className="flex min-w-28 items-center gap-2.5">
                <span className="w-16 shrink-0 text-sm tabular-nums">
                  {value.toLocaleString("es-CR", {
                    maximumFractionDigits: 4,
                  })}
                  %
                </span>
                <Progress
                  value={relativePercent}
                  className="hidden max-w-24 flex-1 md:flex"
                />
              </div>
            )
          },
        },
        {
          accessorKey: "status",
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Estado" />
          ),
          meta: { headerTitle: "Estado" },
          cell: ({ row }: any) => {
            const filial = row.original as Filial
            const active = filial.status === "active"
            return (
              <Badge
                variant={active ? "success-light" : "secondary"}
                radius="full"
                size="sm"
              >
                {active ? "Activa" : "Inactiva"}
              </Badge>
            )
          },
        },
        ...(canManage
          ? [
              {
                id: "actions",
                header: "",
                enableHiding: false,
                cell: ({ row }: any) => {
                  const filial = row.original as Filial
                  return (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Editar filial ${filial.code}`}
                        onClick={() => onEdit(filial)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    </div>
                  )
                },
              },
            ]
          : []),
      ] as any[],
    [canManage, maxCoefficient, onEdit]
  )

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: visibleFiliales,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 15 },
    },
    getRowId: (row: Filial) => row.id,
  } as any)

  const totalLabel = filiales.length === 1 ? "filial" : "filiales"

  return (
    <Frame spacing="sm">
      <FramePanel className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <InputGroup className="w-full sm:w-72">
            <InputGroupAddon align="inline-start">
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => onQueryChange(event.currentTarget.value)}
              placeholder="Buscar por código o edificio"
              aria-label="Buscar filiales"
            />
          </InputGroup>
          <Filters
            fields={filterFields}
            query={filterQuery}
            onQueryChange={setFilterQuery}
            labels={filterLabelsEs}
            operatorLabels={filterOperatorLabelsEs}
            showClear
          />
          <div className="ms-auto flex items-center gap-2">
            <DataGrid
              table={table as any}
              recordCount={visibleFiliales.length}
              isLoading={loading}
              i18n={{ labels: { toggleColumns: "Columnas visibles" } }}
            >
              <DataGridColumnVisibility
                table={table as any}
                trigger={
                  <Button variant="outline" size="sm">
                    <Columns3 aria-hidden="true" />
                    <span className="hidden sm:inline">Columnas</span>
                  </Button>
                }
              />
            </DataGrid>
          </div>
        </div>

        {error && (
          <div
            className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            <span className="flex items-center gap-2">
              <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
              {error}
            </span>
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw aria-hidden="true" />
              Reintentar
            </Button>
          </div>
        )}

        {loading && filiales.length === 0 ? (
          <div
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
            role="status"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando filiales…
          </div>
        ) : visibleFiliales.length === 0 ? (
          <div className="grid justify-items-start gap-3 p-5">
            <p className="text-sm font-medium">
              {query || filterQuery.rules.length > 0
                ? "No hay filiales que coincidan con los filtros."
                : "Todavía no hay filiales registradas."}
            </p>
            <p className="text-sm text-muted-foreground">
              {query || filterQuery.rules.length > 0
                ? "Prueba otro código, edificio o limpia los filtros."
                : "Crea la primera filial o carga un reporte XLSX para empezar."}
            </p>
            {!query && filterQuery.rules.length === 0 && canManage && (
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
          <DataGrid
            table={table as any}
            recordCount={visibleFiliales.length}
            isLoading={loading}
            tableLayout={{ width: "auto" }}
            i18n={{ labels: { toggleColumns: "Columnas visibles" } }}
          >
            <DataGridTable />
            <div className="border-t px-4 py-2.5">
              <DataGridPagination
                rowsPerPageLabel="Filas por página"
                info="{from}–{to} de {count}"
              />
            </div>
          </DataGrid>
        )}

        <FrameFooter className="flex-row items-center justify-between border-t py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando {visibleFiliales.length} de {filiales.length} {totalLabel}
          </span>
          {filterQuery.rules.length > 0 && (
            <button
              type="button"
              onClick={() => setFilterQuery(createFilterQuery())}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </FrameFooter>
      </FramePanel>
    </Frame>
  )
}
