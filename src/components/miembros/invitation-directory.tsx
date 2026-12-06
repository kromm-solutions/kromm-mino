import type { ReactNode } from "react"
import { useMemo, useState } from "react"
import { useTable } from "@tanstack/react-table"
import {
  CircleAlert,
  LoaderCircle,
  Mail,
  MailCheck,
  Plus,
  RotateCw,
  Search,
  UserRoundX,
} from "lucide-react"
import { ConfirmActionDialog } from "@/components/app-shell/confirm-action-dialog"
import { Badge } from "@/components/reui/badge"
import {
  DataGrid,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import {
  createFilterQuery,
  Filters,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters"
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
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
import type { CondominiumInvitation } from "./miembros-api"
import { roleLabels } from "./miembros-model"

const invitationStatusLabels: Record<CondominiumInvitation["status"], string> =
  {
    pending: "Enviada",
    provider_unconfigured: "Correo sin configurar",
    delivery_failed: "No se pudo entregar",
    delivery_uncertain: "Entrega sin confirmar",
  }

export function InvitationDirectory({
  invitations,
  workingInvitationId,
  onResend,
  onRevoke,
  onAddMember,
  tabsSlot,
}: {
  invitations: CondominiumInvitation[]
  workingInvitationId: string | null
  onResend: (invitation: CondominiumInvitation) => void
  onRevoke: (invitation: CondominiumInvitation) => Promise<void>
  onAddMember?: () => void
  tabsSlot?: ReactNode
}) {
  const [invitationToRevoke, setInvitationToRevoke] =
    useState<CondominiumInvitation | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [filterQuery, setFilterQuery] = useState<FilterQuery>(() =>
    createFilterQuery()
  )

  const filterFields = useMemo<FilterField[]>(
    () => [
      {
        id: "role",
        label: "Rol",
        type: "select",
        options: (
          Object.keys(roleLabels) as Array<keyof typeof roleLabels>
        ).map((key) => ({
          value: key,
          label: roleLabels[key],
        })),
      },
      {
        id: "status",
        label: "Estado",
        type: "select",
        options: (
          Object.keys(invitationStatusLabels) as Array<
            CondominiumInvitation["status"]
          >
        ).map((key) => ({
          value: key,
          label: invitationStatusLabels[key],
        })),
      },
    ],
    []
  )

  const visibleInvitations = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    return invitations.filter((invitation) => {
      if (normalizedQuery) {
        const searchable =
          `${invitation.email} ${roleLabels[invitation.role]} ${invitationStatusLabels[invitation.status]}`.toLocaleLowerCase(
            "es"
          )
        if (!searchable.includes(normalizedQuery)) return false
      }
      return matchesFilterQuery(invitation, filterQuery, {
        role: (entry) => entry.role,
        status: (entry) => entry.status,
      })
    })
  }, [filterQuery, invitations, query])

  async function confirmRevoke() {
    if (!invitationToRevoke) return
    setRevoking(true)
    setError(null)
    try {
      await onRevoke(invitationToRevoke)
      setInvitationToRevoke(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo revocar la invitación."
      )
    } finally {
      setRevoking(false)
    }
  }

  const columns = useMemo(
    () =>
      [
        {
          accessorKey: "email",
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Invitación" />
          ),
          meta: { headerTitle: "Invitación" },
          cell: ({ row }: any) => {
            const invitation = row.original as CondominiumInvitation
            return (
              <div className="flex min-w-0 items-center gap-3">
                <IconTile size="sm" variant="frame" aria-hidden="true">
                  {invitation.status === "pending" ? <MailCheck /> : <Mail />}
                </IconTile>
                <span className="truncate font-medium text-foreground">
                  {invitation.email}
                </span>
              </div>
            )
          },
        },
        {
          accessorKey: "role",
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Rol" />
          ),
          meta: { headerTitle: "Rol" },
          cell: ({ row }: any) => {
            const invitation = row.original as CondominiumInvitation
            return (
              <Badge variant="outline" radius="full">
                {roleLabels[invitation.role]}
              </Badge>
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
            const invitation = row.original as CondominiumInvitation
            return (
              <Badge
                radius="full"
                variant={
                  invitation.status === "pending"
                    ? "success-light"
                    : "warning-light"
                }
              >
                {invitationStatusLabels[invitation.status]}
              </Badge>
            )
          },
        },
        {
          accessorKey: "expiresAt",
          header: ({ column }: any) => (
            <DataGridColumnHeader column={column} title="Vence" />
          ),
          meta: { headerTitle: "Vence" },
          cell: ({ row }: any) => {
            const invitation = row.original as CondominiumInvitation
            return (
              <span className="text-sm text-muted-foreground tabular-nums">
                {new Date(invitation.expiresAt).toLocaleDateString("es-CR")}
              </span>
            )
          },
        },
        {
          id: "actions",
          header: "",
          enableHiding: false,
          cell: ({ row }: any) => {
            const invitation = row.original as CondominiumInvitation
            const working = workingInvitationId === invitation.id
            return (
              <div className="flex justify-end gap-1.5">
                <Button
                  aria-label={`Reenviar invitación a ${invitation.email}`}
                  disabled={working}
                  onClick={() => onResend(invitation)}
                  size="sm"
                  variant="outline"
                >
                  {working ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="animate-spin"
                    />
                  ) : (
                    <RotateCw aria-hidden="true" />
                  )}
                  Reenviar
                </Button>
                <Button
                  aria-label={`Revocar invitación de ${invitation.email}`}
                  disabled={working}
                  onClick={() => setInvitationToRevoke(invitation)}
                  size="sm"
                  variant="ghost"
                >
                  <UserRoundX aria-hidden="true" />
                  Revocar
                </Button>
              </div>
            )
          },
        },
      ] as any[],
    [onResend, workingInvitationId]
  )

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: visibleInvitations,
    getRowId: (row: CondominiumInvitation) => row.id,
  } as any)

  const totalLabel =
    invitations.length === 1 ? "invitación" : "invitaciones"

  return (
    <>
      <Frame spacing="sm">
        <FramePanel className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <InputGroup className="w-full sm:w-72">
              <InputGroupAddon align="inline-start">
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Buscar correo, rol o estado…"
                aria-label="Buscar invitaciones"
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
            {tabsSlot && <div className="ms-auto shrink-0">{tabsSlot}</div>}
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

          {visibleInvitations.length === 0 ? (
            <div className="grid justify-items-start gap-2 p-5">
              <p className="text-sm font-medium">
                {query || filterQuery.rules.length > 0
                  ? "No hay invitaciones que coincidan con los filtros."
                  : "No hay invitaciones pendientes."}
              </p>
              <p className="text-sm text-muted-foreground">
                {query || filterQuery.rules.length > 0
                  ? "Ajusta la búsqueda o limpia los filtros para ver el resto."
                  : "Cuando invites a una persona al condominio aparecerá aquí hasta que acepte el acceso."}
              </p>
              {invitations.length === 0 && onAddMember && (
                <Button size="sm" variant="outline" onClick={onAddMember}>
                  <Plus aria-hidden="true" />
                  Agregar miembro
                </Button>
              )}
            </div>
          ) : (
            <DataGrid
              table={table as any}
              recordCount={visibleInvitations.length}
              tableLayout={{ width: "auto" }}
            >
              <DataGridTable />
            </DataGrid>
          )}

          <FrameFooter className="flex-row items-center justify-between border-t py-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Mostrando {visibleInvitations.length} de {invitations.length}{" "}
              {totalLabel}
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
      <ConfirmActionDialog
        open={invitationToRevoke !== null}
        onOpenChange={(open) => {
          if (!open && !revoking) setInvitationToRevoke(null)
        }}
        title="Revocar invitación"
        description={`El enlace enviado a ${invitationToRevoke?.email ?? "esta persona"} dejará de funcionar.`}
        confirmLabel="Revocar invitación"
        pending={revoking}
        error={error}
        onConfirm={() => void confirmRevoke()}
      />
    </>
  )
}
