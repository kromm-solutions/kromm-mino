import type * as React from "react"
import { MemberFormDialog } from "./member-form-dialog"
import { MemberUnitDialog } from "./member-unit-dialog"
import { MemberRevokeDialog } from "./member-revoke-dialog"

type MemberDialogsProps = {
  form: React.ComponentProps<typeof MemberFormDialog>
  units: React.ComponentProps<typeof MemberUnitDialog>
  revoke: React.ComponentProps<typeof MemberRevokeDialog>
}

export function MemberDialogs({ form, units, revoke }: MemberDialogsProps) {
  return (
    <>
      <MemberFormDialog {...form} />
      <MemberUnitDialog {...units} />
      <MemberRevokeDialog {...revoke} />
    </>
  )
}
