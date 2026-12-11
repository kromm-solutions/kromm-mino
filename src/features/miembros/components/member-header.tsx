import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"

type MemberHeaderProps = {
  condominiumName?: string
  onAddMember: () => void
}

export function MemberHeader({
  condominiumName = "tu condominio",
  onAddMember,
}: MemberHeaderProps) {
  return (
    <PageHeader>
      <PageHeaderContent>
        <PageHeaderTitle>Miembros</PageHeaderTitle>
        <PageHeaderDescription>
          Personas y roles de {condominiumName}.
        </PageHeaderDescription>
      </PageHeaderContent>
      <PageHeaderActions>
        <Button onClick={onAddMember}>
          <Plus aria-hidden="true" />
          Agregar miembro
        </Button>
      </PageHeaderActions>
    </PageHeader>
  )
}
