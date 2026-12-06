import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Archive, LoaderCircle } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { ConfirmActionDialog } from "@/components/app-shell/confirm-action-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  addCommitteeMember,
  listCommitteeMembers,
  revokeCommitteeMember,
  updateCommittee,
  type Committee,
  type CommitteeMember,
  type CommitteeOwner,
} from "./comites-api"
import { CommitteeMembersSection } from "./committee-members-section"
import { CommitteeOwnerForm } from "./committee-owner-form"
import { CommitteeSettingsForm } from "./committee-settings-form"
import { isCurrentCommitteeMember } from "./committee-management-model"

export function CommitteeManagementDialog({
  open,
  onOpenChange,
  condominiumId,
  committee,
  owners,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  committee: Committee | null
  owners: CommitteeOwner[]
  onSaved: () => Promise<void>
}) {
  const [confirmation, setConfirmation] = useState<
    | { kind: "status" }
    | { kind: "remove-member"; member: CommitteeMember }
    | null
  >(null)
  const [members, setMembers] = useState<CommitteeMember[]>([])
  const [name, setName] = useState("")
  const [administrativeReports, setAdministrativeReports] = useState(false)
  const [financialReports, setFinancialReports] = useState(false)
  const [ownerId, setOwnerId] = useState("")
  const [validUntil, setValidUntil] = useState("")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshMembers = useCallback(async () => {
    if (!committee) return
    setLoading(true)
    setError(null)
    try {
      setMembers(await listCommitteeMembers(condominiumId, committee.id))
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cargar la lista del comité."
      )
    } finally {
      setLoading(false)
    }
  }, [committee, condominiumId])

  useEffect(() => {
    if (!open || !committee) return
    setName(committee.name)
    setAdministrativeReports(committee.administrativeReports)
    setFinancialReports(committee.financialReports)
    setOwnerId("")
    setValidUntil("")
    setError(null)
    void refreshMembers()
  }, [committee, open, refreshMembers])

  const activeMembers = members.filter(isCurrentCommitteeMember)
  const activeOwnerMembershipIds = new Set(
    activeMembers.map((member) => member.unitMembershipId)
  )
  const availableOwners = owners.filter(
    (owner) => !activeOwnerMembershipIds.has(owner.id)
  )

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!committee) return
    setSaving(true)
    setError(null)
    try {
      await updateCommittee(condominiumId, committee.id, {
        name: name.trim(),
        administrativeReports,
        financialReports,
      })
      await onSaved()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron guardar los ajustes."
      )
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!committee) return
    const status = committee.status === "active" ? "archived" : "active"
    setSaving(true)
    setError(null)
    try {
      await updateCommittee(condominiumId, committee.id, { status })
      await onSaved()
      setConfirmation(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cambiar el estado del comité."
      )
    } finally {
      setSaving(false)
    }
  }

  async function addOwner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!committee || !ownerId) return
    setSaving(true)
    setError(null)
    try {
      await addCommitteeMember(
        condominiumId,
        committee.id,
        ownerId,
        validUntil
          ? new Date(`${validUntil}T23:59:59`).toISOString()
          : undefined
      )
      setOwnerId("")
      setValidUntil("")
      await refreshMembers()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo agregar al propietario."
      )
    } finally {
      setSaving(false)
    }
  }

  async function removeMember(member: CommitteeMember) {
    if (!committee) return
    setSaving(true)
    setError(null)
    try {
      await revokeCommitteeMember(condominiumId, committee.id, member.id)
      await refreshMembers()
      setConfirmation(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo quitar al propietario."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,54rem)] sm:max-w-3xl sm:rounded-xl">
          <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle>{committee?.name ?? "Comité"}</DialogTitle>
              {committee && (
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
              )}
            </div>
            <DialogDescription>
              Administra propietarios y accesos a informes.
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5 sm:p-6">
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {committee && (
              <CommitteeSettingsForm
                name={name}
                onNameChange={setName}
                administrativeReports={administrativeReports}
                onAdministrativeReportsChange={setAdministrativeReports}
                financialReports={financialReports}
                onFinancialReportsChange={setFinancialReports}
                saving={saving}
                onSubmit={saveSettings}
              />
            )}

            {committee?.status === "active" && (
              <CommitteeOwnerForm
                availableOwners={availableOwners}
                ownerId={ownerId}
                onOwnerChange={setOwnerId}
                validUntil={validUntil}
                onValidUntilChange={setValidUntil}
                saving={saving}
                onSubmit={addOwner}
              />
            )}

            <CommitteeMembersSection
              members={members}
              activeCount={activeMembers.length}
              loading={loading}
              saving={saving}
              canRemove={committee?.status === "active"}
              onRemove={(member) => {
                setError(null)
                setConfirmation({ kind: "remove-member", member })
              }}
            />
          </div>
          <DialogFooter className="shrink-0">
            {committee && (
              <Button
                type="button"
                variant={committee.status === "active" ? "outline" : "default"}
                onClick={() => {
                  setError(null)
                  setConfirmation({ kind: "status" })
                }}
                disabled={saving}
              >
                {saving ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Archive aria-hidden="true" />
                )}
                {committee.status === "active"
                  ? "Archivar comité"
                  : "Reactivar comité"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmActionDialog
        open={confirmation !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !saving) setConfirmation(null)
        }}
        title={
          confirmation?.kind === "remove-member"
            ? `Quitar a ${confirmation.member.name} del comité`
            : confirmation && committee
              ? committee.status === "active"
                ? `Archivar el comité ${committee.name}`
                : `Reactivar el comité ${committee.name}`
              : "Confirmar acción"
        }
        description={
          confirmation?.kind === "remove-member"
            ? "La participación del propietario se cerrará y quedará en el historial del comité."
            : confirmation && committee
              ? committee.status === "active"
                ? "El comité dejará de estar disponible para la operación diaria."
                : "El comité volverá a estar disponible para la operación diaria."
              : ""
        }
        confirmLabel={
          confirmation?.kind === "remove-member"
            ? "Quitar del comité"
            : confirmation && committee
              ? committee.status === "active"
                ? "Archivar comité"
                : "Reactivar comité"
              : "Confirmar"
        }
        pending={saving}
        error={error}
        onConfirm={() => {
          if (confirmation?.kind === "remove-member") {
            void removeMember(confirmation.member)
          } else if (confirmation?.kind === "status") {
            void changeStatus()
          }
        }}
      />
    </>
  )
}
