import type * as React from "react"
import { ConfirmActionDialog } from "@/components/app-shell/confirm-action-dialog"
import type { CondominiumMember } from "../services/miembros-api"

type MemberRevokeDialogProps = Omit<
  React.ComponentProps<typeof ConfirmActionDialog>,
  "title" | "description" | "confirmLabel" | "open"
> & {
  member: CondominiumMember | null
}

export function MemberRevokeDialog({
  member,
  ...props
}: MemberRevokeDialogProps) {
  return (
    <ConfirmActionDialog
      {...props}
      open={member !== null}
      title={`Revocar acceso a ${member?.name ?? "este miembro"}`}
      description="La persona dejará de acceder a este condominio. La membresía se conservará en el historial."
      confirmLabel="Revocar acceso"
    />
  )
}
