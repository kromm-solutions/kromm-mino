import { useState } from "react"
import {
  LoaderCircle,
  Mail,
  MailCheck,
  RotateCw,
  UserRoundX,
} from "lucide-react"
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
}: {
  invitations: CondominiumInvitation[]
  workingInvitationId: string | null
  onResend: (invitation: CondominiumInvitation) => void
  onRevoke: (invitation: CondominiumInvitation) => Promise<void>
}) {
  const [invitationToRevoke, setInvitationToRevoke] =
    useState<CondominiumInvitation | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [error, setError] = useState<string | null>(null)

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

  if (invitations.length === 0) return null

  return (
    <>
      <Frame spacing="sm">
        <FramePanel className="p-0">
          <FrameHeader className="flex-row items-center gap-3 p-4">
            <IconTile variant="soft" size="sm" aria-hidden="true">
              <Mail />
            </IconTile>
            <div className="grid min-w-0 gap-0.5">
              <FrameTitle>Invitaciones pendientes</FrameTitle>
              <FrameDescription>
                {invitations.length}{" "}
                {invitations.length === 1 ? "persona" : "personas"} por
                incorporarse
              </FrameDescription>
            </div>
          </FrameHeader>
          {error && (
            <p
              className="border-t px-4 py-3 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          <ul className="divide-y">
            {invitations.map((invitation) => (
              <li
                className="flex flex-wrap items-center gap-3 px-4 py-3"
                key={invitation.id}
              >
                <IconTile size="sm" variant="frame" aria-hidden="true">
                  {invitation.status === "pending" ? <MailCheck /> : <Mail />}
                </IconTile>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {invitation.email}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {roleLabels[invitation.role]} · Vence el{" "}
                    {new Date(invitation.expiresAt).toLocaleDateString("es-CR")}
                  </p>
                </div>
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
                <div className="flex w-full justify-end gap-2 sm:w-auto">
                  <Button
                    aria-label={`Reenviar invitación a ${invitation.email}`}
                    disabled={workingInvitationId === invitation.id}
                    onClick={() => onResend(invitation)}
                    size="sm"
                    variant="outline"
                  >
                    {workingInvitationId === invitation.id ? (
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
                    disabled={workingInvitationId === invitation.id}
                    onClick={() => setInvitationToRevoke(invitation)}
                    size="sm"
                    variant="ghost"
                  >
                    <UserRoundX aria-hidden="true" />
                    Revocar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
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
