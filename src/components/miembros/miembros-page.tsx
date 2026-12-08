import { Users } from "lucide-react"
import { PageEmpty } from "@/components/app-shell/page-empty"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { IconTile } from "@/components/reui/icon-tile"
import { InvitationDirectory } from "./invitation-directory"
import { MemberDialogs } from "./member-dialogs"
import { MemberDirectory } from "./member-directory"
import { MemberHeader } from "./member-header"
import { MemberSummary } from "./member-summary"
import { useMiembrosController } from "./use-miembros-controller"

export function MiembrosPage() {
  const { context, directory, invitations, dialogs, notice } =
    useMiembrosController()

  if (context.loading) {
    return (
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!context.condominiumId) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <EmptyTitle>Aún no hay un condominio seleccionado</EmptyTitle>
            <EmptyDescription>
              {context.error ??
                "Selecciona un condominio para administrar sus miembros."}
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  if (!context.canManage) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile size="lg" aria-hidden="true">
              <Users />
            </IconTile>
            <EmptyTitle>Miembros</EmptyTitle>
            <EmptyDescription>
              Solo propietarios y administradores pueden consultar y gestionar
              los miembros del condominio.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <MemberHeader
        condominiumName={context.condominium?.name}
        onAddMember={directory.onAddMember}
      />
      {notice && <PageNotice>{notice}</PageNotice>}
      <MemberSummary members={directory.members} seats={directory.seats} />
      <MemberDirectory {...directory} />
      <InvitationDirectory {...invitations} />
      <MemberDialogs
        form={dialogs.form}
        units={{ ...dialogs.units, condominiumId: context.condominiumId }}
        revoke={dialogs.revoke}
      />
    </PageLayout>
  )
}
