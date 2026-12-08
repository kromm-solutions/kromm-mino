import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { LoaderCircle, Plus, Users } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { CommitteeDirectory } from "./committee-directory"
import { CommitteeFormDialog } from "./committee-form-dialog"
import { CommitteeManagementDialog } from "./committee-management-dialog"
import { CommitteeSummary } from "./committee-summary"
import {
  createCommittee,
  listCommittees,
  listCommitteeOwners,
  type Committee,
  type CommitteeOwner,
} from "./comites-api"

export function ComitesPage() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
    error: condominiumError,
  } = useCondominium()
  const [committees, setCommittees] = useState<Committee[]>([])
  const [owners, setOwners] = useState<CommitteeOwner[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string | null>(
    null
  )
  const requestSequence = useRef(0)

  const role = activeCondominium?.role
  const canManage = role === "owner" || role === "manager"
  const selectedCommittee =
    committees.find((item) => item.id === selectedCommitteeId) ?? null

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId || !canManage) {
      setCommittees([])
      setOwners([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [nextCommittees, nextOwners] = await Promise.all([
        listCommittees(activeCondominiumId),
        listCommitteeOwners(activeCondominiumId),
      ])
      if (requestId !== requestSequence.current) return
      setCommittees(nextCommittees)
      setOwners(nextOwners)
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setCommittees([])
      setOwners([])
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los comités."
      )
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage])

  useEffect(() => {
    setQuery("")
    setSelectedCommitteeId(null)
    void refresh()
  }, [activeCondominiumId, refresh])

  const filteredCommittees = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    if (!normalizedQuery) return committees
    return committees.filter((committee) =>
      committee.name.toLocaleLowerCase("es").includes(normalizedQuery)
    )
  }, [committees, query])

  async function handleCreate(input: {
    name: string
    administrativeReports: boolean
    financialReports: boolean
    members: Array<{ unitMembershipId: string }>
  }) {
    if (!activeCondominiumId) return
    setSaving(true)
    try {
      const committee = await createCommittee(activeCondominiumId, input)
      await refresh()
      setSelectedCommitteeId(committee.id)
    } finally {
      setSaving(false)
    }
  }

  if (condominiumsLoading) {
    return (
      <div className="mx-auto grid min-h-64 w-full max-w-6xl place-items-center p-4 sm:p-6 lg:p-8">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Cargando tu espacio…
        </p>
      </div>
    )
  }

  if (!activeCondominiumId) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame>
          <FramePanel className="grid justify-items-start gap-4">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Aún no hay un condominio seleccionado
              </h1>
              <p className="text-sm text-muted-foreground">
                {condominiumError ??
                  "Selecciona un condominio para revisar sus comités."}
              </p>
            </div>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  if (!canManage) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame>
          <FramePanel className="grid justify-items-start gap-3">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">Comités</h1>
              <p className="text-sm text-muted-foreground">
                Solo propietarios y administradores pueden consultar y gestionar
                los comités.
              </p>
            </div>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  const activeCount = committees.filter(
    (committee) => committee.status === "active"
  ).length

  return (
    <>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <div className="grid gap-0.5">
              <h1 className="text-2xl font-semibold tracking-tight">Comités</h1>
              <p className="text-sm text-muted-foreground">
                Participación y acceso a informes de {activeCondominium?.name}.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setFormOpen(true)}
            disabled={owners.length === 0}
          >
            <Plus aria-hidden="true" />
            Crear comité
          </Button>
        </header>

        <CommitteeSummary total={committees.length} active={activeCount} />

        <CommitteeDirectory
          committees={filteredCommittees}
          total={committees.length}
          loading={loading}
          error={error}
          query={query}
          canCreate={owners.length > 0}
          onQueryChange={setQuery}
          onRefresh={() => void refresh()}
          onCreate={() => setFormOpen(true)}
          onSelect={(committee) => setSelectedCommitteeId(committee.id)}
        />
      </div>

      <CommitteeFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        owners={owners}
        saving={saving}
        onSave={handleCreate}
      />
      <CommitteeManagementDialog
        open={selectedCommittee !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCommitteeId(null)
        }}
        condominiumId={activeCondominiumId}
        committee={selectedCommittee}
        owners={owners}
        onSaved={refresh}
      />
    </>
  )
}
