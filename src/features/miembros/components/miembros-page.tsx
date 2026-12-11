import { Users } from "lucide-react"
import { PageEmpty } from "@/components/app-shell/page-empty"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { InvitationDirectory } from "./invitation-directory"
import { MemberDialogs } from "./member-dialogs"
import { MemberDirectory } from "./member-directory"
import { MemberHeader } from "./member-header"
import { MemberSummary } from "./member-summary"
import { useMiembrosController } from "../hooks/use-miembros-controller"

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

  const tabsControl = (
    <TabsList>
      <TabsTrigger value="members">
        Miembros
        <Badge variant="secondary" radius="full" size="xs">
          {directory.members.length}
        </Badge>
      </TabsTrigger>
      <TabsTrigger value="invitations">
        Invitaciones
        <Badge variant="secondary" radius="full" size="xs">
          {invitations.invitations.length}
        </Badge>
      </TabsTrigger>
    </TabsList>
  )

  return (
    <PageLayout>
      <MemberHeader
        condominiumName={context.condominium?.name}
        onAddMember={directory.onAddMember}
      />
      {notice && <PageNotice>{notice}</PageNotice>}
      <MemberSummary members={directory.members} seats={directory.seats} />
      <Tabs defaultValue="members">
        <TabsContent value="members" className="mt-0">
          <MemberDirectory {...directory} tabsSlot={tabsControl} />
        </TabsContent>
        <TabsContent value="invitations" className="mt-0">
          <InvitationDirectory
            {...invitations}
            onAddMember={directory.onAddMember}
            tabsSlot={tabsControl}
          />
        </TabsContent>
      </Tabs>
      <MemberDialogs
        form={dialogs.form}
        units={{ ...dialogs.units, condominiumId: context.condominiumId }}
        revoke={dialogs.revoke}
      />
    </PageLayout>
  )
}
