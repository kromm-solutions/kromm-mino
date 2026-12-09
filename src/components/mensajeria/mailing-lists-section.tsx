import { Archive, Plus, Users } from "lucide-react"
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
import type { MailingList } from "./mensajeria-api"

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function MailingListsSection({
  lists,
  residentCount,
  saving,
  onCreate,
  onArchive,
}: {
  lists: MailingList[]
  residentCount: number
  saving: boolean
  onCreate: () => void
  onArchive: (list: MailingList) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
          <div className="grid gap-0.5">
            <FrameTitle>Listas de correo</FrameTitle>
            <FrameDescription>
              {lists.length} versiones actuales
            </FrameDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onCreate}
            disabled={residentCount === 0}
          >
            <Plus aria-hidden="true" />
            Nueva
          </Button>
        </FrameHeader>
      </FramePanel>
      <FramePanel className="p-0">
        {lists.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            {residentCount
              ? "Crea una lista con los residentes que recibirán tus comunicados."
              : "No hay residentes activos para agregar a listas."}
          </p>
        ) : (
          <div className="divide-y">
            {lists.map((list) => (
              <article
                key={list.id}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                <IconTile variant="soft" size="sm" aria-hidden="true">
                  <Users />
                </IconTile>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {list.name} · v{list.version}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Creada {formatDate(list.createdAt)}
                  </p>
                </div>
                <Badge
                  variant={
                    list.status === "active" ? "success-light" : "secondary"
                  }
                  radius="full"
                >
                  {list.status === "active" ? "Activa" : "Archivada"}
                </Badge>
                {list.status === "active" && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={"Archivar " + list.name}
                    disabled={saving}
                    onClick={() => onArchive(list)}
                  >
                    <Archive aria-hidden="true" />
                  </Button>
                )}
              </article>
            ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
