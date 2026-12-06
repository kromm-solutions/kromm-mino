import { useCallback, useEffect, useRef, useState } from "react"
import { LoaderCircle, Plus, RefreshCw, UserRound, Users } from "lucide-react"
import { authClient } from "@/api/auth-client"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { ConfirmActionDialog } from "@/components/app-shell/confirm-action-dialog"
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
import { MemberFormDialog } from "@/components/miembros/member-form-dialog"
import { MemberUnitDialog } from "@/components/miembros/member-unit-dialog"
import {
  addMember,
  listMembersWithSeats,
  revokeMember,
  updateMemberRole,
  type CondominiumMember,
  type CondominiumSeatSummary,
} from "@/components/miembros/miembros-api"

const roleLabels: Record<CondominiumMember["role"], string> = {
  owner: "Propietario",
  manager: "Administrador",
  finance: "Finanzas",
  security: "Seguridad",
  resident: "Residente",
}

export function MemberSettings({ active }: { active: boolean }) {
  const { data: session } = authClient.useSession()
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [members, setMembers] = useState<CondominiumMember[]>([])
  const [seats, setSeats] = useState<CondominiumSeatSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [unitsMember, setUnitsMember] = useState<CondominiumMember | null>(null)
  const [memberToRevoke, setMemberToRevoke] =
    useState<CondominiumMember | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const requestSequence = useRef(0)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"
  const isOwner = activeCondominium?.role === "owner"

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId || !canManage) {
      setMembers([])
      setSeats(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const result = await listMembersWithSeats(activeCondominiumId)
      if (requestId === requestSequence.current) {
        setMembers(result.members)
        setSeats(result.seats)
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
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage])

  useEffect(() => {
    if (active && canManage) {
      void refresh()
      return
    }
    requestSequence.current += 1
    setMembers([])
    setSeats(null)
    setLoading(false)
  }, [active, canManage, refresh])

  async function handleAdd(input: {
    email: string
    role: CondominiumMember["role"]
  }) {
    if (!activeCondominiumId) return
    await addMember(activeCondominiumId, input)
    await refresh()
  }

  async function handleRoleChange(
    membershipId: string,
    role: CondominiumMember["role"]
  ) {
    if (!activeCondominiumId) return
    await updateMemberRole(activeCondominiumId, membershipId, role)
    await refresh()
  }

  async function handleRevoke() {
    const member = memberToRevoke
    if (!member) return
    if (!activeCondominiumId) return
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

  if (!activeCondominiumId) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Selecciona un condominio para administrar sus miembros.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  if (!canManage) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Solo propietarios y administradores pueden consultar y gestionar los
            miembros del condominio.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  return (
    <>
      <div className="grid gap-4">
        <Frame spacing="sm">
          <FramePanel>
            <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
              <div className="grid gap-0.5">
                <FrameTitle>Directorio del condominio</FrameTitle>
                <FrameDescription>
                  {loading
                    ? "Actualizando miembros…"
                    : seats
                      ? `${members.length} ${members.length === 1 ? "miembro" : "miembros"} en ${activeCondominium.name} · ${seats.usedSeats}/${seats.seatLimit ?? "∞"} asientos (${seats.planName})`
                      : `${members.length} ${members.length === 1 ? "miembro" : "miembros"} en ${activeCondominium.name}`}
                </FrameDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Actualizar miembros"
                  onClick={() => void refresh()}
                  disabled={loading}
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={loading ? "animate-spin" : undefined}
                  />
                </Button>
                <Button size="sm" onClick={() => setFormOpen(true)}>
                  <Plus aria-hidden="true" />
                  Agregar
                </Button>
              </div>
            </FrameHeader>
          </FramePanel>
          <FramePanel className="p-0">
            {error && (
              <p
                role="alert"
                className="border-b px-4 py-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            {loading && members.length === 0 ? (
              <p
                role="status"
                className="flex items-center gap-2 p-4 text-sm text-muted-foreground"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Cargando miembros…
              </p>
            ) : members.length === 0 ? (
              <div className="grid justify-items-start gap-3 p-4">
                <IconTile variant="soft" size="sm" aria-hidden="true">
                  <Users />
                </IconTile>
                <p className="text-sm text-muted-foreground">
                  Aún no hay miembros. Agrega a las personas que forman parte
                  del condominio.
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {members.map((member) => (
                  <article
                    key={member.id}
                    className="flex flex-wrap items-center gap-3 px-4 py-3"
                  >
                    <IconTile variant="soft" size="sm" aria-hidden="true">
                      <UserRound />
                    </IconTile>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {member.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.email}
                      </p>
                    </div>
                    <Badge
                      variant={
                        member.role === "owner" ? "primary-light" : "secondary"
                      }
                      radius="full"
                    >
                      {roleLabels[member.role]}
                    </Badge>
                    <div className="flex w-full justify-end gap-2 sm:w-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setUnitsMember(member)}
                      >
                        Unidades
                      </Button>
                      {(isOwner ||
                        (member.role !== "owner" &&
                          member.role !== "manager")) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={revokingId === member.id}
                          onClick={() => {
                            setError(null)
                            setMemberToRevoke(member)
                          }}
                        >
                          {revokingId === member.id && (
                            <LoaderCircle
                              aria-hidden="true"
                              className="animate-spin"
                            />
                          )}
                          Quitar
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </FramePanel>
        </Frame>
      </div>

      <MemberFormDialog
        open={active && formOpen}
        onOpenChange={setFormOpen}
        manager={!isOwner}
        members={members}
        seats={seats}
        currentMemberId={
          members.find((member) => member.userId === session?.user.id)?.id
        }
        onSave={handleAdd}
        onRoleChange={handleRoleChange}
      />
      <MemberUnitDialog
        open={active && unitsMember !== null}
        onOpenChange={(open) => {
          if (!open) setUnitsMember(null)
        }}
        condominiumId={activeCondominiumId}
        member={unitsMember}
        manager={!isOwner}
      />
      <ConfirmActionDialog
        open={memberToRevoke !== null}
        onOpenChange={(open) => {
          if (!open && revokingId === null) setMemberToRevoke(null)
        }}
        title={`Revocar acceso a ${memberToRevoke?.name ?? "este miembro"}`}
        description="La persona dejará de acceder a este condominio. La membresía se conservará en el historial."
        confirmLabel="Revocar acceso"
        pending={revokingId !== null}
        error={error}
        onConfirm={() => void handleRevoke()}
      />
    </>
  )
}
