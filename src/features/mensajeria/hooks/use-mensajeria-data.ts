import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  listMembers,
  type CondominiumMember,
} from "@/features/miembros/services/miembros-api"
import {
  getMailSettings,
  listMailingLists,
  listMessageCampaigns,
  listMessageTemplates,
  type MailingList,
  type MailSettings,
  type MessageCampaign,
  type MessageTemplate,
} from "../services/mensajeria-api"

export function useMensajeriaData() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
    error: condominiumError,
  } = useCondominium()
  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [lists, setLists] = useState<MailingList[]>([])
  const [campaigns, setCampaigns] = useState<MessageCampaign[]>([])
  const [members, setMembers] = useState<CondominiumMember[]>([])
  const [mailSettings, setMailSettings] = useState<MailSettings>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestSequence = useRef(0)
  const campaignRequestSequence = useRef(0)

  const role = activeCondominium?.role
  const canManage = role === "owner" || role === "manager"
  const residents = useMemo(
    () =>
      members
        .filter((member) => member.role === "resident")
        .map(({ id, name, email }) => ({ id, name, email })),
    [members]
  )

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    const campaignRequestId = ++campaignRequestSequence.current
    if (!activeCondominiumId || !canManage) {
      setTemplates([])
      setLists([])
      setCampaigns([])
      setMembers([])
      setMailSettings(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [
        nextTemplates,
        nextLists,
        nextCampaigns,
        nextSettings,
        nextMembers,
      ] = await Promise.all([
        listMessageTemplates(activeCondominiumId),
        listMailingLists(activeCondominiumId),
        listMessageCampaigns(activeCondominiumId),
        getMailSettings(activeCondominiumId),
        listMembers(activeCondominiumId),
      ])
      if (requestId !== requestSequence.current) return
      setTemplates(nextTemplates)
      setLists(nextLists)
      if (campaignRequestId === campaignRequestSequence.current) {
        setCampaigns(nextCampaigns)
      }
      setMailSettings(nextSettings)
      setMembers(nextMembers)
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setTemplates([])
      setLists([])
      if (campaignRequestId === campaignRequestSequence.current) {
        setCampaigns([])
      }
      setMembers([])
      setMailSettings(null)
      setError(
        cause instanceof Error ? cause.message : "No se pudo cargar Mensajería."
      )
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage])

  const refreshCampaigns = useCallback(async () => {
    if (!activeCondominiumId || !canManage) return null
    const requestId = ++campaignRequestSequence.current
    try {
      const nextCampaigns = await listMessageCampaigns(activeCondominiumId)
      if (requestId === campaignRequestSequence.current) {
        setCampaigns(nextCampaigns)
        return nextCampaigns
      }
      return null
    } catch (cause) {
      if (requestId === campaignRequestSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron actualizar las campañas."
        )
      }
      return null
    }
  }, [activeCondominiumId, canManage])

  useEffect(() => {
    void refresh()
  }, [activeCondominiumId, refresh])

  const activeCampaignCount = campaigns.filter(
    (campaign) =>
      campaign.status === "pending" ||
      campaign.status === "processing" ||
      campaign.status === "provider_unconfigured"
  ).length

  useEffect(() => {
    if (activeCampaignCount === 0) return
    const interval = window.setInterval(() => void refreshCampaigns(), 10_000)
    return () => window.clearInterval(interval)
  }, [activeCampaignCount, refreshCampaigns])

  return {
    activeCondominium,
    activeCondominiumId,
    condominiumsLoading,
    condominiumError,
    canManage,
    templates,
    lists,
    campaigns,
    setCampaigns,
    residents,
    mailSettings,
    setMailSettings,
    loading,
    error,
    setError,
    activeCampaignCount,
    refresh,
    refreshCampaigns,
  }
}
