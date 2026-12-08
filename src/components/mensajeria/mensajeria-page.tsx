import { CampaignsSection } from "./campaigns-section"
import { MailingListsSection } from "./mailing-lists-section"
import { MessageTemplatesSection } from "./message-templates-section"
import { MensajeriaDialogs } from "./mensajeria-dialogs"
import { MensajeriaAccessState } from "./mensajeria-access-state"
import { MensajeriaPageHeader } from "./mensajeria-page-header"
import { MensajeriaSummary } from "./mensajeria-summary"
import { useMensajeriaController } from "./use-mensajeria-controller"

export function MensajeriaPage() {
  const controller = useMensajeriaController()

  if (
    controller.condominiumsLoading ||
    !controller.activeCondominiumId ||
    !controller.canManage
  ) {
    return (
      <MensajeriaAccessState
        loading={controller.condominiumsLoading}
        condominiumId={controller.activeCondominiumId}
        condominiumError={controller.condominiumError}
        canManage={controller.canManage}
      />
    )
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <MensajeriaPageHeader
          condominiumName={controller.activeCondominium?.name ?? ""}
          canPrepareCampaign={
            controller.templates.some(
              (template) => template.status === "active"
            ) && controller.lists.some((list) => list.status === "active")
          }
          onOpenSettings={() => controller.setSettingsOpen(true)}
          onPrepareCampaign={() => controller.setComposerOpen(true)}
        />

        <MensajeriaSummary
          campaignCount={controller.campaigns.length}
          activeCampaignCount={controller.activeCampaignCount}
          residentCount={controller.residents.length}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <MessageTemplatesSection
            templates={controller.templates}
            saving={controller.saving}
            onCreate={() => {
              controller.setEditingTemplate(null)
              controller.setTemplateOpen(true)
            }}
            onEdit={(template) => {
              controller.setEditingTemplate(template)
              controller.setTemplateOpen(true)
            }}
            onArchive={(template) => controller.archiveTemplate(template)}
          />
          <MailingListsSection
            lists={controller.lists}
            residentCount={controller.residents.length}
            saving={controller.saving}
            onCreate={() => controller.setListOpen(true)}
            onArchive={(list) => controller.archiveList(list)}
          />
        </div>

        <CampaignsSection
          campaigns={controller.campaigns}
          loading={controller.loading}
          error={controller.error}
          query={controller.query}
          onQueryChange={controller.setQuery}
          onRefresh={() => void controller.refresh()}
          onSelect={(campaign) => controller.setSelectedCampaignId(campaign.id)}
        />
      </div>

      <MensajeriaDialogs
        condominiumId={controller.activeCondominiumId}
        templates={controller.templates}
        lists={controller.lists}
        residents={controller.residents}
        settings={controller.mailSettings}
        saving={controller.saving}
        checking={controller.checking}
        error={controller.error}
        templateOpen={controller.templateOpen}
        editingTemplate={controller.editingTemplate}
        onTemplateOpenChange={(open) => {
          controller.setTemplateOpen(open)
          if (!open) controller.setEditingTemplate(null)
        }}
        onSaveTemplate={controller.saveTemplate}
        listOpen={controller.listOpen}
        onListOpenChange={controller.setListOpen}
        onSaveList={controller.createList}
        settingsOpen={controller.settingsOpen}
        onSettingsOpenChange={controller.setSettingsOpen}
        onSaveSettings={controller.saveSettings}
        onCheckSettings={controller.verifySettings}
        composerOpen={controller.composerOpen}
        onComposerOpenChange={controller.setComposerOpen}
        onPreview={controller.preview}
        onConfirmCampaign={controller.registerCampaign}
        selectedCampaign={controller.selectedCampaign}
        onCampaignOpenChange={(open) => {
          if (!open) controller.setSelectedCampaignId(null)
        }}
        onRetryCampaign={controller.retryCampaign}
        archiveTarget={controller.archiveTarget}
        onArchiveOpenChange={(open) => {
          if (!open && !controller.saving) controller.setArchiveTarget(null)
        }}
        onConfirmArchive={() => void controller.confirmArchive()}
      />
    </>
  )
}
