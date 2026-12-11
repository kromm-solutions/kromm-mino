import { useEffect } from "react"
import { useMensajeriaActions } from "./use-mensajeria-actions"
import { useMensajeriaData } from "./use-mensajeria-data"

export function useMensajeriaController() {
  const data = useMensajeriaData()
  const actions = useMensajeriaActions({
    condominiumId: data.activeCondominiumId,
    refresh: data.refresh,
    refreshCampaigns: data.refreshCampaigns,
    setCampaigns: data.setCampaigns,
    setMailSettings: data.setMailSettings,
    setError: data.setError,
  })
  useEffect(() => {
    actions.setQuery("")
    actions.setSelectedCampaignId(null)
  }, [data.activeCondominiumId])
  const selectedCampaign =
    data.campaigns.find(
      (campaign) => campaign.id === actions.selectedCampaignId
    ) ?? null

  return {
    ...data,
    ...actions,
    selectedCampaign,
  }
}
