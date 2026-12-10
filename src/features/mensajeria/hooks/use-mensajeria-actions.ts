import { useState, type Dispatch, type SetStateAction } from "react"
import type {
  MailingList,
  MailSettings,
  MessageCampaign,
  MessageTemplate,
} from "../services/mensajeria-api"
import type { MensajeriaArchiveTarget } from "../types/mensajeria-model"
import {
  archiveMailingList,
  checkMailSettings,
  confirmMessage,
  createMailingList,
  createMessageTemplate,
  previewMessage,
  retryFailedMessage,
  saveMailSettings,
  updateMessageTemplate,
} from "../services/mensajeria-api"

export function useMensajeriaActions({
  condominiumId,
  refresh,
  refreshCampaigns,
  setCampaigns,
  setMailSettings,
  setError,
}: {
  condominiumId: string | null
  refresh: () => Promise<void>
  refreshCampaigns: () => Promise<MessageCampaign[] | null>
  setCampaigns: Dispatch<SetStateAction<MessageCampaign[]>>
  setMailSettings: Dispatch<SetStateAction<MailSettings>>
  setError: Dispatch<SetStateAction<string | null>>
}) {
  const [saving, setSaving] = useState(false)
  const [checking, setChecking] = useState(false)
  const [query, setQuery] = useState("")
  const [templateOpen, setTemplateOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] =
    useState<MessageTemplate | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] =
    useState<MensajeriaArchiveTarget>(null)
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    null
  )

  async function saveTemplate(
    input: { name: string; subject: string; body: string },
    template: MessageTemplate | null
  ) {
    if (!condominiumId) return
    setSaving(true)
    try {
      if (template) {
        await updateMessageTemplate(condominiumId, {
          templateKey: template.templateKey,
          expectedVersion: template.version,
          ...input,
        })
      } else {
        await createMessageTemplate(condominiumId, input)
      }
      await refresh()
    } finally {
      setSaving(false)
    }
  }

  function archiveTemplate(template: MessageTemplate) {
    if (!condominiumId || template.status === "archived") return
    setError(null)
    setArchiveTarget({ kind: "template", item: template })
  }

  function archiveList(list: MailingList) {
    if (!condominiumId || list.status === "archived") return
    setError(null)
    setArchiveTarget({ kind: "list", item: list })
  }

  async function confirmArchive() {
    const target = archiveTarget
    if (!condominiumId || !target) return
    setSaving(true)
    setError(null)
    try {
      if (target.kind === "template") {
        await updateMessageTemplate(condominiumId, {
          templateKey: target.item.templateKey,
          expectedVersion: target.item.version,
          status: "archived",
        })
      } else {
        await archiveMailingList(condominiumId, target.item)
      }
      await refresh()
      setArchiveTarget(null)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : target.kind === "template"
            ? "No se pudo archivar la plantilla."
            : "No se pudo archivar la lista."
      )
    } finally {
      setSaving(false)
    }
  }

  async function createList(input: {
    name: string
    members: Array<{ membershipId: string }>
  }) {
    if (!condominiumId) return
    setSaving(true)
    try {
      await createMailingList(condominiumId, input)
      await refresh()
    } finally {
      setSaving(false)
    }
  }

  async function preview(templateVersionId: string, listVersionId: string) {
    if (!condominiumId) throw new Error("Selecciona un condominio.")
    setSaving(true)
    try {
      return await previewMessage(condominiumId, {
        templateVersionId,
        listVersionId,
      })
    } finally {
      setSaving(false)
    }
  }

  async function registerCampaign(previewId: string) {
    if (!condominiumId) return
    setSaving(true)
    try {
      const campaign = await confirmMessage(
        condominiumId,
        previewId,
        globalThis.crypto.randomUUID()
      )
      await refresh()
      setSelectedCampaignId(campaign.id)
    } finally {
      setSaving(false)
    }
  }

  async function retryCampaign(campaignId: string) {
    if (!condominiumId) return
    setSaving(true)
    try {
      const retry = await retryFailedMessage(
        condominiumId,
        campaignId,
        globalThis.crypto.randomUUID()
      )
      setCampaigns((current) => [
        retry,
        ...current.filter((campaign) => campaign.id !== retry.id),
      ])
      setSelectedCampaignId(retry.id)
      void refreshCampaigns()
    } finally {
      setSaving(false)
    }
  }

  async function saveSettings(input: Parameters<typeof saveMailSettings>[1]) {
    if (!condominiumId) return
    setSaving(true)
    try {
      setMailSettings(await saveMailSettings(condominiumId, input))
    } finally {
      setSaving(false)
    }
  }

  async function verifySettings() {
    if (!condominiumId) throw new Error("Selecciona un condominio.")
    setChecking(true)
    try {
      const result = await checkMailSettings(condominiumId)
      setMailSettings((current) =>
        current ? { ...current, providerAvailability: result.status } : current
      )
      return result
    } finally {
      setChecking(false)
    }
  }

  return {
    saving,
    checking,
    query,
    setQuery,
    templateOpen,
    setTemplateOpen,
    editingTemplate,
    setEditingTemplate,
    listOpen,
    setListOpen,
    composerOpen,
    setComposerOpen,
    settingsOpen,
    setSettingsOpen,
    archiveTarget,
    setArchiveTarget,
    selectedCampaignId,
    setSelectedCampaignId,
    saveTemplate,
    archiveTemplate,
    archiveList,
    confirmArchive,
    createList,
    preview,
    registerCampaign,
    retryCampaign,
    saveSettings,
    verifySettings,
  }
}
