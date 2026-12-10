import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Plus, Users } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { PageEmpty } from "@/components/app-shell/page-empty"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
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
} from "../services/comites-api"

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
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!activeCondominiumId) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <EmptyTitle>Aún no hay un condominio seleccionado</EmptyTitle>
            <EmptyDescription>
              {condominiumError ??
                "Selecciona un condominio para revisar sus comités."}
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  if (!canManage) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <EmptyTitle>Comités</EmptyTitle>
            <EmptyDescription>
              Solo propietarios y administradores pueden consultar y gestionar
              los comités.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  const activeCount = committees.filter(
    (committee) => committee.status === "active"
  ).length

  return (
    <>
      <PageLayout>
        <PageHeader>
          <PageHeaderContent>
            <PageHeaderTitle>Comités</PageHeaderTitle>
            <PageHeaderDescription>
              Participación y acceso a informes de {activeCondominium?.name}.
            </PageHeaderDescription>
          </PageHeaderContent>
          <PageHeaderActions>
            <Button
              onClick={() => setFormOpen(true)}
              disabled={owners.length === 0}
            >
              <Plus aria-hidden="true" />
              Crear comité
            </Button>
          </PageHeaderActions>
        </PageHeader>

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
      </PageLayout>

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
