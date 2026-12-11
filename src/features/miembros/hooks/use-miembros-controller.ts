import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { authClient } from "@/services/auth-client"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  addMember,
  createInvitation,
  listInvitations,
  listMembersWithSeats,
  MembersApiError,
  resendInvitation,
  revokeInvitation,
  revokeMember,
  updateMemberRole,
  type CondominiumInvitation,
  type CondominiumMember,
  type CondominiumSeatSummary,
} from "../services/miembros-api"
import { roleLabels } from "../types/miembros-model"

export function useMiembrosController() {
  const { data: session } = authClient.useSession()
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
    error: condominiumError,
  } = useCondominium()
  const [members, setMembers] = useState<CondominiumMember[]>([])
  const [seats, setSeats] = useState<CondominiumSeatSummary | null>(null)
  const [invitations, setInvitations] = useState<CondominiumInvitation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [unitsMember, setUnitsMember] = useState<CondominiumMember | null>(null)
  const [memberToRevoke, setMemberToRevoke] =
    useState<CondominiumMember | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [workingInvitationId, setWorkingInvitationId] = useState<string | null>(
    null
  )
  const requestSequence = useRef(0)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"
  const isOwner = activeCondominium?.role === "owner"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId || !canManage) {
      setMembers([])
      setSeats(null)
      setInvitations([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [memberResult, nextInvitations] = await Promise.all([
        listMembersWithSeats(activeCondominiumId),
        listInvitations(activeCondominiumId),
      ])
      if (requestId === requestSequence.current) {
        setMembers(memberResult.members)
        setSeats(memberResult.seats)
        setInvitations(nextInvitations)
      }
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudo cargar la lista de miembros."
        )
        setMembers([])
        setSeats(null)
        setInvitations([])
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage])

  useEffect(() => {
    setMembers([])
    setSeats(null)
    setInvitations([])
    setQuery("")
    void refresh()
  }, [activeCondominiumId, refresh])

  const filteredMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    if (!normalizedQuery) return members
    return members.filter((member) =>
      [member.name, member.email, roleLabels[member.role]]
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalizedQuery)
    )
  }, [members, query])

  async function handleAdd(input: {
    email: string
    role: CondominiumMember["role"]
  }) {
    if (!activeCondominiumId) return
    setNotice(null)
    try {
      await addMember(activeCondominiumId, input)
      setNotice("Miembro agregado al condominio.")
    } catch (cause) {
      if (
        !(cause instanceof MembersApiError) ||
        cause.code !== "account-not-found"
      ) {
        throw cause
      }

      try {
        const invitation = await createInvitation(activeCondominiumId, input)
        setNotice(
          invitation.status === "pending"
            ? `Invitación enviada a ${invitation.email}.`
            : `La invitación para ${invitation.email} quedó guardada, pero el correo no se envió. Revisa la configuración de correo y reenvíala.`
        )
      } catch (inviteError) {
        if (
          inviteError instanceof MembersApiError &&
          inviteError.code === "account-exists"
        ) {
          await addMember(activeCondominiumId, input)
          setNotice("Miembro agregado al condominio.")
        } else {
          throw inviteError
        }
      }
    }
    await refresh()
  }

  async function handleResendInvitation(invitation: CondominiumInvitation) {
    if (!activeCondominiumId) return
    setWorkingInvitationId(invitation.id)
    setError(null)
    setNotice(null)
    try {
      const result = await resendInvitation(activeCondominiumId, invitation.id)
      setNotice(
        result.status === "pending"
          ? `Invitación enviada de nuevo a ${result.email}.`
          : `No se pudo enviar el correo a ${result.email}. Revisa el proveedor configurado.`
      )
      await refresh()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo reenviar la invitación."
      )
    } finally {
      setWorkingInvitationId(null)
    }
  }

  async function handleRevokeInvitation(invitation: CondominiumInvitation) {
    if (!activeCondominiumId) return
    setWorkingInvitationId(invitation.id)
    setError(null)
    setNotice(null)
    try {
      await revokeInvitation(activeCondominiumId, invitation.id)
      setNotice(`Invitación revocada para ${invitation.email}.`)
      await refresh()
    } finally {
      setWorkingInvitationId(null)
    }
  }

  async function handleRevokeMember() {
    const member = memberToRevoke
    if (!member || !activeCondominiumId) return
    setRevokingId(member.id)
    setError(null)
    try {
      await revokeMember(activeCondominiumId, member.id)
      await refresh()
      setMemberToRevoke(null)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo quitar al miembro."
      )
    } finally {
      setRevokingId(null)
    }
  }

  async function handleRoleChange(
    membershipId: string,
    role: CondominiumMember["role"]
  ) {
    if (!activeCondominiumId) return
    await updateMemberRole(activeCondominiumId, membershipId, role)
    setNotice("Rol actualizado.")
    await refresh()
  }

  function requestRevoke(member: CondominiumMember) {
    setError(null)
    setMemberToRevoke(member)
  }

  return {
    context: {
      loading: condominiumsLoading,
      condominium: activeCondominium,
      condominiumId: activeCondominiumId,
      error: condominiumError,
      canManage,
      isOwner,
    },
    directory: {
      members,
      seats,
      filteredMembers,
      loading,
      error,
      query,
      isOwner,
      revokingId,
      onQueryChange: setQuery,
      onRefresh: () => void refresh(),
      onAddMember: () => setFormOpen(true),
      onManageUnits: setUnitsMember,
      onRequestRevoke: requestRevoke,
    },
    invitations: {
      invitations,
      workingInvitationId,
      onResend: (invitation: CondominiumInvitation) =>
        void handleResendInvitation(invitation),
      onRevoke: handleRevokeInvitation,
    },
    dialogs: {
      form: {
        open: formOpen,
        onOpenChange: setFormOpen,
        manager: !isOwner,
        members,
        seats,
        currentMemberId: members.find(
          (member) => member.userId === session?.user.id
        )?.id,
        onSave: handleAdd,
        onRoleChange: handleRoleChange,
      },
      units: {
        open: unitsMember !== null,
        onOpenChange: (open: boolean) => {
          if (!open) setUnitsMember(null)
        },
        condominiumId: activeCondominiumId,
        member: unitsMember,
        manager: !isOwner,
      },
      revoke: {
        member: memberToRevoke,
        onOpenChange: (open: boolean) => {
          if (!open && revokingId === null) setMemberToRevoke(null)
        },
        pending: revokingId !== null,
        error,
        onConfirm: () => void handleRevokeMember(),
      },
    },
    notice,
  }
}
