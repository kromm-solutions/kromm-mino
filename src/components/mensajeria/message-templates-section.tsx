import { Archive, Plus } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import type { MessageTemplate } from "./mensajeria-api"

export function MessageTemplatesSection({
  templates,
  saving,
  onCreate,
  onEdit,
  onArchive,
}: {
  templates: MessageTemplate[]
  saving: boolean
  onCreate: () => void
  onEdit: (template: MessageTemplate) => void
  onArchive: (template: MessageTemplate) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-3 p-0">
          <div className="grid gap-0.5">
            <FrameTitle>Plantillas</FrameTitle>
            <FrameDescription>
              {templates.length} versiones actuales
            </FrameDescription>
          </div>
          <Button size="sm" variant="outline" onClick={onCreate}>
            <Plus aria-hidden="true" />
            Nueva
          </Button>
        </FrameHeader>
      </FramePanel>
      <FramePanel className="p-0">
        {templates.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Crea una plantilla para iniciar tus comunicaciones.
          </p>
        ) : (
          <div className="divide-y">
            {templates.map((template) => (
              <article key={template.id} className="grid gap-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={template.status === "archived"}
                    onClick={() => onEdit(template)}
                    className="min-w-0 truncate text-left text-sm font-medium hover:underline disabled:cursor-default disabled:no-underline"
                  >
                    {template.name} · v{template.version}
                  </button>
                  <Badge
                    variant={
                      template.status === "active"
                        ? "success-light"
                        : "secondary"
                    }
                    radius="full"
                  >
                    {template.status === "active" ? "Activa" : "Archivada"}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {template.subject}
                </p>
                <div className="flex justify-end gap-2">
                  {template.status === "active" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => onArchive(template)}
                    >
                      <Archive aria-hidden="true" />
                      Archivar
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={template.status === "archived"}
                    onClick={() => onEdit(template)}
                  >
                    Nueva versión
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
