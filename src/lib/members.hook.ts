import { useQuery } from "@tanstack/react-query"
import { fetchCondominiumMembers } from "./members.service"

export function useCondominiumMembers(condominiumId: string | null) {
  return useQuery({
    queryKey: ["condominiums", condominiumId, "members"],
    queryFn: async () => {
      if (!condominiumId) return []
      return fetchCondominiumMembers(condominiumId)
    },
    enabled: !!condominiumId,
  })
}
