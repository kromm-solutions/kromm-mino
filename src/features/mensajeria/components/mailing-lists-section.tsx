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
import type { MailingList } from "../services/mensajeria-api"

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
            <FrameTitle className="flex items-center gap-2">
              <Users
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              Listas de correo
            </FrameTitle>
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
          <div className="grid justify-items-start gap-2 border-t p-5">
            <p className="text-sm font-medium">
              {residentCount
                ? "Organiza tus destinatarios"
                : "No hay residentes disponibles"}
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              {residentCount
                ? "Crea una lista con los residentes que recibirán tus comunicados."
                : "Los residentes activos aparecerán aquí cuando estén disponibles para recibir comunicados."}
            </p>
            {residentCount > 0 && (
              <Button size="sm" onClick={onCreate}>
                <Plus aria-hidden="true" />
                Crear lista
              </Button>
            )}
          </div>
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
