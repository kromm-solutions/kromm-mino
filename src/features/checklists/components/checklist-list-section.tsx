import {
  Archive,
  CheckSquare,
  ClipboardCheck,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import type { Checklist } from "../services/checklists-api"
import {
  formatChecklistDate,
  getActiveVersion,
  getDraftVersion,
} from "../lib/checklists-formatters"

export function ChecklistListSection({
  checklists,
  visibleChecklists,
  loading,
  query,
  onQueryChange,
  canManage,
  pendingChecklistId,
  onCreate,
  onPublish,
  onBeginRun,
  onNewVersion,
  onArchive,
}: {
  checklists: Checklist[]
  visibleChecklists: Checklist[]
  loading: boolean
  query: string
  onQueryChange: (query: string) => void
  canManage: boolean
  pendingChecklistId: string | null
  onCreate: () => void
  onPublish: (checklist: Checklist) => void
  onBeginRun: (checklist: Checklist) => void
  onNewVersion: (checklist: Checklist) => void
  onArchive: (checklist: Checklist) => void
}) {
  return (
    <Frame spacing="sm" stacked>
      <FrameHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-1">
          <FrameTitle>Listas de verificación</FrameTitle>
          <FrameDescription>
            {checklists.length} {checklists.length === 1 ? "lista" : "listas"} ·
            Las rondas conservan la versión con la que se iniciaron.
          </FrameDescription>
        </div>
        <InputGroup className="w-full sm:max-w-xs">
          <InputGroupAddon align="inline-start">
            <Search aria-hidden="true" className="size-3.5" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar checklists"
            aria-label="Buscar checklists"
          />
        </InputGroup>
      </FrameHeader>
      <FramePanel className="grid gap-3">
        {loading && checklists.length === 0 ? (
          <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Cargando listas…
          </div>
        ) : visibleChecklists.length ? (
          visibleChecklists.map((checklist) => {
            const active = getActiveVersion(checklist)
            const draft = getDraftVersion(checklist)
            const current = draft ?? active ?? checklist.versions[0]
            const busy = pendingChecklistId === checklist.id
            return (
              <article key={checklist.id}>
                <FramePanel className="grid gap-4 sm:flex sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <IconTile variant="soft" className="mt-0.5 text-primary">
                      <CheckSquare aria-hidden="true" />
                    </IconTile>
                    <div className="grid min-w-0 gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{current.name}</h3>
                        {active ? (
                          <Badge variant="success-light" radius="full">
                            Activa · v{active.version}
                          </Badge>
                        ) : (
                          <Badge variant="outline" radius="full">
                            Sin publicar
                          </Badge>
                        )}
                        {draft && (
                          <Badge variant="warning-light" radius="full">
                            Borrador · v{draft.version}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {current.description || "Sin descripción."}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {active?.tasks.length ?? current.tasks.length} tareas ·
                        Actualizado {formatChecklistDate(checklist.updatedAt)}
                      </p>
                      {draft && canManage && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            Al activar, esta versión reemplazará a la actual.
                          </span>
                          <Button
                            size="sm"
                            disabled={busy || draft.tasks.length === 0}
                            onClick={() => onPublish(checklist)}
                          >
                            {busy && <LoaderCircle className="animate-spin" />}
                            Activar versión {draft.version}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">
                    {active && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => onBeginRun(checklist)}
                      >
                        {busy ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <ClipboardCheck aria-hidden="true" />
                        )}
                        Iniciar ronda
                      </Button>
                    )}
                    {canManage && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => onNewVersion(checklist)}
                        >
                          <Plus aria-hidden="true" />
                          Nueva versión
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Archivar ${current.name}`}
                          disabled={busy}
                          onClick={() => onArchive(checklist)}
                        >
                          <Archive aria-hidden="true" />
                        </Button>
                      </>
                    )}
                  </div>
                </FramePanel>
              </article>
            )
          })
        ) : (
          <div className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <CheckSquare aria-hidden="true" />
            </IconTile>
            <div className="grid gap-1">
              <h3 className="font-medium">
                {checklists.length
                  ? "No encontramos resultados"
                  : "Todavía no hay checklists"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {checklists.length
                  ? "Prueba con otro nombre o descripción."
                  : "Crea una lista para organizar las tareas de las rondas."}
              </p>
            </div>
            {!checklists.length && canManage && (
              <Button onClick={onCreate}>
                <Plus aria-hidden="true" />
                Crear checklist
              </Button>
            )}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
