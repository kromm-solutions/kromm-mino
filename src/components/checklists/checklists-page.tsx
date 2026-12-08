import {
  CheckSquare,
  CircleAlert,
  ClipboardCheck,
  History,
  LoaderCircle,
  Plus,
  RefreshCw,
} from "lucide-react"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { ChecklistArchiveDialog } from "./checklist-archive-dialog"
import { ChecklistEditorDialog } from "./checklist-editor-dialog"
import { ChecklistListSection } from "./checklist-list-section"
import { ChecklistRunDialog } from "./checklist-run-dialog"
import { ChecklistSummaryTile } from "./checklist-summary-tile"
import { RecentChecklistRunsSection } from "./recent-checklist-runs-section"
import { useChecklistsController } from "./use-checklists-controller"

export function ChecklistsPage() {
  const controller = useChecklistsController()

  if (controller.condominiumsLoading) {
    return (
      <div className="mx-auto flex min-h-48 w-full max-w-6xl items-center justify-center p-6 text-sm text-muted-foreground">
        <LoaderCircle className="mr-2 size-4 animate-spin" aria-hidden="true" />
        Cargando el espacio de trabajo…
      </div>
    )
  }

  if (!controller.activeCondominium || !controller.activeCondominiumId) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <CheckSquare aria-hidden="true" />
            </IconTile>
            <FrameTitle>Selecciona un condominio</FrameTitle>
            <FrameDescription>
              Elige un condominio para consultar sus checklists.
            </FrameDescription>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Checklists</h1>
          <p className="text-sm text-muted-foreground">
            Listas operativas y rondas de {controller.activeCondominium.name}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={controller.loading}
            onClick={() => void controller.refresh()}
          >
            {controller.loading ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            Actualizar
          </Button>
          {controller.canManage && (
            <Button onClick={controller.openCreate}>
              <Plus aria-hidden="true" />
              Nuevo checklist
            </Button>
          )}
        </div>
      </header>

      {!controller.canRead ? (
        <Frame spacing="sm">
          <FramePanel className="grid justify-items-center gap-3 py-10 text-center">
            <IconTile>
              <CircleAlert aria-hidden="true" />
            </IconTile>
            <FrameTitle>Acceso no disponible</FrameTitle>
            <FrameDescription>
              Los checklists están disponibles para administración y seguridad.
            </FrameDescription>
          </FramePanel>
        </Frame>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ChecklistSummaryTile
              icon={<CheckSquare aria-hidden="true" />}
              label="Listas activas"
              value={`${controller.counts.ready} / ${controller.counts.lists}`}
            />
            <ChecklistSummaryTile
              icon={<ClipboardCheck aria-hidden="true" />}
              label="Tareas en listas"
              value={controller.counts.tasks.toLocaleString("es-CR")}
            />
            <ChecklistSummaryTile
              icon={<History aria-hidden="true" />}
              label="Rondas en curso"
              value={controller.counts.inProgress.toLocaleString("es-CR")}
            />
            <ChecklistSummaryTile
              icon={<CircleAlert aria-hidden="true" />}
              label="Tu acceso"
              value={controller.canManage ? "Administración" : "Seguridad"}
            />
          </div>

          {controller.error && (
            <p role="alert" className="text-sm text-destructive">
              {controller.error}
            </p>
          )}

          <ChecklistListSection
            checklists={controller.checklists}
            visibleChecklists={controller.visibleChecklists}
            loading={controller.loading}
            query={controller.query}
            onQueryChange={controller.setQuery}
            canManage={controller.canManage}
            pendingChecklistId={controller.pendingChecklistId}
            onCreate={controller.openCreate}
            onPublish={controller.publishDraft}
            onBeginRun={controller.beginRun}
            onNewVersion={controller.openNewVersion}
            onArchive={(checklist) => {
              controller.setArchiveTarget(checklist)
              controller.setArchiveDialogOpen(true)
            }}
          />
          <RecentChecklistRunsSection
            runs={controller.runs}
            onSelectRun={controller.setRunDialogId}
          />
        </>
      )}

      <ChecklistEditorDialog
        open={controller.editorOpen}
        onOpenChange={(open) => {
          controller.setEditorOpen(open)
          if (!open) controller.setEditingChecklist(null)
        }}
        checklist={controller.editingChecklist}
        saving={controller.saving}
        onSave={controller.saveChecklist}
      />

      <ChecklistRunDialog
        open={controller.runDialogId !== null}
        onOpenChange={(open) => {
          if (!open) controller.setRunDialogId(null)
        }}
        condominiumId={controller.activeCondominiumId}
        runId={controller.runDialogId}
        canOperate={controller.canOperate}
      />

      <ChecklistArchiveDialog
        open={controller.archiveDialogOpen}
        onOpenChange={controller.setArchiveDialogOpen}
        checklist={controller.archiveTarget}
        busy={controller.pendingChecklistId !== null}
        onConfirm={() => void controller.archiveSelectedChecklist()}
      />
    </div>
  )
}
