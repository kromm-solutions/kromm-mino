import { useMemo, useState } from "react"
import { useTable } from "@tanstack/react-table"
import {
  CircleAlert,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  DataGrid,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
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
import {
  filterLabelsEs,
  filterOperatorLabelsEs,
  matchesFilterQuery,
} from "@/lib/reui-filters-es"
import type { CondominiumMember } from "./miembros-api"
import { roleLabels } from "./miembros-model"
import { initials } from "@/lib/formats/initials"

export function MemberDirectory({
  members,
  filteredMembers,
  loading,
  error,
  query,
  isOwner,
  revokingId,
  onQueryChange,
  onRefresh,
  onAddMember,
  onManageUnits,
  onRequestRevoke,
}: {
  members: CondominiumMember[]
  filteredMembers: CondominiumMember[]
  loading: boolean
  error: string | null
  query: string
  isOwner: boolean
  revokingId: string | null
  onQueryChange: (query: string) => void
  onRefresh: () => void
  onAddMember: () => void
  onManageUnits: (member: CondominiumMember) => void
  onRequestRevoke: (member: CondominiumMember) => void
}) {
  const columns = useMemo(
    () =>
      [
        {
          accessorKey: "name",
          header: "Miembro",
          cell: ({ row }: any) => {
            const member = row.original as CondominiumMember
            return (
              <div className="flex items-center gap-3">
                <div
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
                  aria-hidden="true"
                >
                  {initials(member.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{member.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {member.email}
                  </p>
                </div>
              </div>
            )
          },
          size: 320,
        },
        {
          accessorKey: "role",
          header: "Rol",
          cell: ({ row }: any) => (
            <Badge variant="secondary">
              {roleLabels[(row.original as CondominiumMember).role]}
            </Badge>
          ),
          size: 140,
        },
        {
          accessorKey: "joinedAt",
          header: "Desde",
          cell: ({ row }: any) =>
            new Date(
              (row.original as CondominiumMember).joinedAt
            ).toLocaleDateString("es-CR"),
          size: 140,
        },
        {
          id: "actions",
          header: "",
          cell: ({ row }: any) => {
            const member = row.original as CondominiumMember
            const canRevoke =
              isOwner || (member.role !== "owner" && member.role !== "manager")
            return (
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onManageUnits(member)}
                >
                  Unidades
                </Button>
                {canRevoke && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={revokingId === member.id}
                    onClick={() => onRequestRevoke(member)}
                  >
                    {revokingId === member.id ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : null}
                    Quitar
                  </Button>
                )}
              </div>
            )
          },
          size: 200,
        },
      ] as any,
    [isOwner, onManageUnits, onRequestRevoke, revokingId]
  )

  const [filterQuery, setFilterQuery] = useState<FilterQuery>(() =>
    createFilterQuery()
  )

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        id: "role",
        label: "Rol",
        type: "select",
        options: (["owner", "manager", "security", "resident"] as const).map(
          (value) => ({
            value,
            label: roleLabels[value],
          })
        ),
      },
      {
        id: "name",
        label: "Nombre",
        type: "text",
        placeholder: "Nombre completo…",
      },
      {
        id: "email",
        label: "Correo",
        type: "text",
        placeholder: "correo@ejemplo.com",
      },
    ],
    []
  )

  const visibleMembers = useMemo(
    () =>
      filteredMembers.filter((member) =>
        matchesFilterQuery(member, filterQuery, {
          role: (entry) => entry.role,
          name: (entry) => entry.name,
          email: (entry) => entry.email,
        })
      ),
    [filterQuery, filteredMembers]
  )

  const roleCounts = useMemo(
    () => ({
      owners: members.filter((entry) => entry.role === "owner").length,
      managersAndSecurity: members.filter(
        (entry) => entry.role === "manager" || entry.role === "security"
      ).length,
      residents: members.filter((entry) => entry.role === "resident").length,
    }),
    [members]
  )

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: visibleMembers,
    getRowId: (row: CondominiumMember) => row.id,
  } as any)

  return (
    <Frame spacing="sm">
      <FramePanel className="overflow-hidden p-0">
        <div className="@container/kpis border-b">
          <dl className="grid grid-cols-2 gap-px bg-border @xl/kpis:grid-cols-4">
            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Total miembros</dt>
              <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {members.length}
              </dd>
              <dd className="truncate text-xs text-muted-foreground tabular-nums">
                {visibleMembers.length} visibles en tabla
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Propietarios</dt>
              <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {roleCounts.owners}
              </dd>
              <dd className="truncate text-xs text-muted-foreground">
                Control total
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">
                Admin. y seguridad
              </dt>
              <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {roleCounts.managersAndSecurity}
              </dd>
              <dd className="truncate text-xs text-muted-foreground">
                Operación diaria
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Residentes</dt>
              <dd className="text-xl font-semibold tracking-tight text-foreground tabular-nums">
                {roleCounts.residents}
              </dd>
              <dd className="truncate text-xs text-muted-foreground">
                Unidades vinculadas
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <InputGroup className="w-full sm:w-72">
            <InputGroupAddon align="inline-start">
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => onQueryChange(event.currentTarget.value)}
              placeholder="Buscar nombre, correo o rol…"
              aria-label="Buscar miembros"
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
          <Button
            variant="outline"
            size="icon"
            className="ms-auto"
            aria-label="Actualizar miembros"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "animate-spin" : undefined}
            />
          </Button>
        </div>

        {error && (
          <div
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            {error}
          </div>
        )}

        {loading && members.length === 0 ? (
          <div
            role="status"
            className="flex items-center gap-2 p-5 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando miembros…
          </div>
        ) : visibleMembers.length === 0 ? (
          <div className="grid gap-2 p-5">
            <p className="text-sm font-medium">
              {query || filterQuery.rules.length > 0
                ? "No hay miembros que coincidan con los filtros."
                : "Todavía no hay miembros registrados."}
            </p>
            {!query && filterQuery.rules.length === 0 && (
              <div>
                <Button size="sm" onClick={onAddMember}>
                  <Plus aria-hidden="true" />
                  Agregar miembro
                </Button>
              </div>
            )}
          </div>
        ) : (
          <DataGrid
            table={table as any}
            recordCount={visibleMembers.length}
            isLoading={loading}
            tableLayout={{ width: "auto" }}
          >
            <DataGridTable />
          </DataGrid>
        )}

        <FrameFooter className="flex-row items-center justify-between border-t py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando {visibleMembers.length} de {members.length} miembros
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
