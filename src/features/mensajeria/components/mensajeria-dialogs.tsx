import { ConfirmActionDialog } from "@/components/app-shell/confirm-action-dialog"
import type { CondominiumMember } from "@/features/miembros/services/miembros-api"
import { CampaignDetailDialog } from "./campaign-detail-dialog"
import { MailingListDialog } from "./mailing-list-dialog"
import { MailSettingsDialog } from "./mail-settings-dialog"
import { MessageComposerDialog } from "./message-composer-dialog"
import { MessageTemplateDialog } from "./message-template-dialog"
import type {
  checkMailSettings,
  MailingList,
  MailSettings,
  MessageCampaign,
  MessageTemplate,
  previewMessage,
  saveMailSettings,
} from "../services/mensajeria-api"
import type { MensajeriaArchiveTarget } from "../types/mensajeria-model"

export function MensajeriaDialogs({
  condominiumId,
  templates,
  lists,
  residents,
  settings,
  saving,
  checking,
  error,
  templateOpen,
  editingTemplate,
  onTemplateOpenChange,
  onSaveTemplate,
  listOpen,
  onListOpenChange,
  onSaveList,
  settingsOpen,
  onSettingsOpenChange,
  onSaveSettings,
  onCheckSettings,
  composerOpen,
  onComposerOpenChange,
  onPreview,
  onConfirmCampaign,
  selectedCampaign,
  onCampaignOpenChange,
  onRetryCampaign,
  archiveTarget,
  onArchiveOpenChange,
  onConfirmArchive,
}: {
  condominiumId: string
  templates: MessageTemplate[]
  lists: MailingList[]
  residents: Array<Pick<CondominiumMember, "id" | "name" | "email">>
  settings: MailSettings
  saving: boolean
  checking: boolean
  error: string | null
  templateOpen: boolean
  editingTemplate: MessageTemplate | null
  onTemplateOpenChange: (open: boolean) => void
  onSaveTemplate: (
    input: { name: string; subject: string; body: string },
    template: MessageTemplate | null
  ) => Promise<void>
  listOpen: boolean
  onListOpenChange: (open: boolean) => void
  onSaveList: (input: {
    name: string
    members: Array<{ membershipId: string }>
  }) => Promise<void>
  settingsOpen: boolean
  onSettingsOpenChange: (open: boolean) => void
  onSaveSettings: (
    input: Parameters<typeof saveMailSettings>[1]
  ) => Promise<void>
  onCheckSettings: () => ReturnType<typeof checkMailSettings>
  composerOpen: boolean
  onComposerOpenChange: (open: boolean) => void
  onPreview: (
    templateVersionId: string,
    listVersionId: string
  ) => ReturnType<typeof previewMessage>
  onConfirmCampaign: (previewId: string) => Promise<void>
  selectedCampaign: MessageCampaign | null
  onCampaignOpenChange: (open: boolean) => void
  onRetryCampaign: (campaignId: string) => Promise<void>
  archiveTarget: MensajeriaArchiveTarget
  onArchiveOpenChange: (open: boolean) => void
  onConfirmArchive: () => void
}) {
  return (
    <>
      <MessageTemplateDialog
        open={templateOpen}
        onOpenChange={onTemplateOpenChange}
        template={editingTemplate}
        saving={saving}
        onSave={onSaveTemplate}
      />
      <MailingListDialog
        open={listOpen}
        onOpenChange={onListOpenChange}
        residents={residents}
        saving={saving}
        onSave={onSaveList}
      />
      <MailSettingsDialog
        open={settingsOpen}
        onOpenChange={onSettingsOpenChange}
        settings={settings}
        saving={saving}
        checking={checking}
        onSave={onSaveSettings}
        onCheck={onCheckSettings}
      />
      <MessageComposerDialog
        open={composerOpen}
        onOpenChange={onComposerOpenChange}
        templates={templates}
        lists={lists}
        saving={saving}
        onPreview={onPreview}
        onConfirm={onConfirmCampaign}
      />
      <CampaignDetailDialog
        open={selectedCampaign !== null}
        onOpenChange={onCampaignOpenChange}
        condominiumId={condominiumId}
        campaign={selectedCampaign}
        onRetry={onRetryCampaign}
      />
      <ConfirmActionDialog
        open={archiveTarget !== null}
        onOpenChange={onArchiveOpenChange}
        title={
          archiveTarget
            ? `Archivar ${archiveTarget.kind === "template" ? "la plantilla" : "la lista"} “${archiveTarget.item.name}”`
            : "Archivar elemento"
        }
        description="Dejará de estar disponible para preparar nuevas campañas. Las campañas existentes conservarán su historial."
        confirmLabel="Archivar"
        pending={saving}
        error={error}
        onConfirm={onConfirmArchive}
      />
    </>
  )
}
