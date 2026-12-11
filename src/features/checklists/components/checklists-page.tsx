import { CheckSquare, CircleAlert, Plus } from "lucide-react"
import { KpiStrip } from "@/components/app-shell/kpi-strip"
import { PageEmpty } from "@/components/app-shell/page-empty"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { ChecklistArchiveDialog } from "./checklist-archive-dialog"
import { ChecklistEditorDialog } from "./checklist-editor-dialog"
import { ChecklistListSection } from "./checklist-list-section"
import { ChecklistRunDialog } from "./checklist-run-dialog"
import { RecentChecklistRunsSection } from "./recent-checklist-runs-section"
import { useChecklistsController } from "../hooks/use-checklists-controller"

export function ChecklistsPage() {
  const controller = useChecklistsController()

  if (controller.condominiumsLoading) {
    return (
      <PageLayout>
        <PageLoading>Cargando tu espacio…</PageLoading>
      </PageLayout>
    )
  }

  if (!controller.activeCondominium || !controller.activeCondominiumId) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <CheckSquare />
            </IconTile>
            <EmptyTitle>Selecciona un condominio</EmptyTitle>
            <EmptyDescription>
              Elige un condominio para consultar sus checklists.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Checklists</PageHeaderTitle>
          <PageHeaderDescription>
            Listas operativas y rondas de {controller.activeCondominium.name}.
          </PageHeaderDescription>
        </PageHeaderContent>
        {controller.canManage && (
          <PageHeaderActions>
            <Button onClick={controller.openCreate}>
              <Plus aria-hidden="true" />
              Nuevo checklist
            </Button>
          </PageHeaderActions>
        )}
      </PageHeader>

      {!controller.canRead ? (
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <CircleAlert />
            </IconTile>
            <EmptyTitle>Acceso no disponible</EmptyTitle>
            <EmptyDescription>
              Los checklists están disponibles para administración y seguridad.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      ) : (
        <>
          <KpiStrip
            columns={4}
            ariaLabel="Resumen de checklists"
            items={[
              {
                label: "Listas activas",
                value: `${controller.counts.ready} / ${controller.counts.lists}`,
                detail: "Versiones listas para operar",
                tone: controller.counts.ready > 0 ? "success" : "default",
              },
              {
                label: "Tareas en listas",
                value: controller.counts.tasks.toLocaleString("es-CR"),
                detail: "Puntos configurados",
              },
              {
                label: "Rondas en curso",
                value: controller.counts.inProgress.toLocaleString("es-CR"),
                detail:
                  controller.counts.inProgress > 0
                    ? "Ejecuciones activas"
                    : "Sin rondas abiertas",
                tone: controller.counts.inProgress > 0 ? "warning" : "default",
              },
              {
                label: "Perfil operativo",
                value: controller.canManage ? "Administración" : "Seguridad",
                detail: controller.canOperate
                  ? "Puede ejecutar rondas"
                  : "Solo lectura",
              },
            ]}
          />

          {controller.error && (
            <PageNotice role="alert">{controller.error}</PageNotice>
          )}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start">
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
          </div>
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
    </PageLayout>
  )
}
