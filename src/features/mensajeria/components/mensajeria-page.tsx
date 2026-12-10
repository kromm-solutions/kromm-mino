import { Check } from "lucide-react"
import { PageLayout } from "@/components/app-shell/page-layout"
import { Frame, FramePanel } from "@/components/reui/frame"
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper"
import { CampaignsSection } from "./campaigns-section"
import { MailingListsSection } from "./mailing-lists-section"
import { MessageTemplatesSection } from "./message-templates-section"
import { MensajeriaDialogs } from "./mensajeria-dialogs"
import { MensajeriaAccessState } from "./mensajeria-access-state"
import { MensajeriaPageHeader } from "./mensajeria-page-header"
import { MensajeriaSummary } from "./mensajeria-summary"
import { useMensajeriaController } from "../hooks/use-mensajeria-controller"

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

  const hasTemplate = controller.templates.some(
    (template) => template.status === "active"
  )
  const hasList = controller.lists.some((list) => list.status === "active")
  const hasMailSettings = Boolean(controller.mailSettings?.fromEmail)
  const hasCampaigns = controller.campaigns.length > 0
  const canPrepareCampaign = hasTemplate && hasList
  const currentStep = !hasMailSettings ? 1 : !hasTemplate ? 2 : !hasList ? 3 : 4

  return (
    <>
      <PageLayout>
        <MensajeriaPageHeader
          condominiumName={controller.activeCondominium?.name ?? ""}
          canPrepareCampaign={canPrepareCampaign}
          onOpenSettings={() => controller.setSettingsOpen(true)}
          onPrepareCampaign={() => controller.setComposerOpen(true)}
        />

        <Frame spacing="sm">
          <FramePanel className="overflow-x-auto">
            <Stepper
              value={currentStep}
              indicators={{
                completed: <Check className="size-3.5" aria-hidden="true" />,
              }}
            >
              <StepperNav className="min-w-xl gap-3">
                <StepperItem step={1} completed={hasMailSettings}>
                  <StepperTrigger
                    onClick={() => controller.setSettingsOpen(true)}
                  >
                    <StepperIndicator>1</StepperIndicator>
                    <StepperTitle className="text-xs sm:text-sm">
                      Configura correo
                    </StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
                <StepperItem step={2} completed={hasTemplate}>
                  <StepperTrigger
                    onClick={() => {
                      controller.setEditingTemplate(null)
                      controller.setTemplateOpen(true)
                    }}
                  >
                    <StepperIndicator>2</StepperIndicator>
                    <StepperTitle className="text-xs sm:text-sm">
                      Crea plantilla
                    </StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
                <StepperItem
                  step={3}
                  completed={hasList}
                  disabled={controller.residents.length === 0}
                >
                  <StepperTrigger onClick={() => controller.setListOpen(true)}>
                    <StepperIndicator>3</StepperIndicator>
                    <StepperTitle className="text-xs sm:text-sm">
                      Define lista
                    </StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
                <StepperItem
                  step={4}
                  completed={hasCampaigns}
                  disabled={!canPrepareCampaign}
                >
                  <StepperTrigger
                    onClick={() => controller.setComposerOpen(true)}
                  >
                    <StepperIndicator>4</StepperIndicator>
                    <StepperTitle className="text-xs sm:text-sm">
                      Prepara campaña
                    </StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              </StepperNav>
            </Stepper>
          </FramePanel>
        </Frame>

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
      </PageLayout>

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
