import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  type CondominiumMember,
  listMembers,
} from "@/components/miembros/miembros-api"
import {
  createRequest,
  listRequestCategories,
  listRequests,
  listRequestUnits,
  type RequestCategory,
  type RequestUnit,
  type ServiceRequest,
} from "@/components/solicitudes/solicitudes-api"
import { type StatusFilter } from "../lib/solicitudes-model"

export function useSolicitudesController() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
    error: condominiumError,
  } = useCondominium()
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [categories, setCategories] = useState<RequestCategory[]>([])
  const [units, setUnits] = useState<RequestUnit[]>([])
  const [members, setMembers] = useState<CondominiumMember[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<StatusFilter>("all")
  const [formOpen, setFormOpen] = useState(false)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  )
  const requestSequence = useRef(0)

  const role = activeCondominium?.role
  const resident = role === "resident"
  const canManage = role === "owner" || role === "manager"
  const canReadUnits = canManage || resident
  const selectedRequest =
    requests.find((item) => item.id === selectedRequestId) ?? null
  const activeCategories = categories.filter(
    (category) => category.status === "active"
  )

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId) {
      setRequests([])
      setCategories([])
      setUnits([])
      setMembers([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [nextRequests, nextCategories, nextUnits] = await Promise.all([
        listRequests(activeCondominiumId),
        listRequestCategories(activeCondominiumId),
        canReadUnits
          ? listRequestUnits(activeCondominiumId)
          : Promise.resolve([] as RequestUnit[]),
      ])
      if (requestId !== requestSequence.current) return
      setRequests(nextRequests)
      setCategories(nextCategories)
      setUnits(nextUnits)
      if (canManage) {
        try {
          const nextMembers = await listMembers(activeCondominiumId)
          if (requestId === requestSequence.current) setMembers(nextMembers)
        } catch {
          if (requestId === requestSequence.current) setMembers([])
        }
      } else {
        setMembers([])
      }
    } catch (cause) {
      if (requestId !== requestSequence.current) return
      setRequests([])
      setCategories([])
      setUnits([])
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar las solicitudes."
      )
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId, canManage, canReadUnits])

  useEffect(() => {
    setQuery("")
    setFilter("all")
    setSelectedRequestId(null)
    void refresh()
  }, [activeCondominiumId, refresh])

  const counts = useMemo(
    () => ({
      all: requests.length,
      new: requests.filter((item) => item.status === "new").length,
      in_progress: requests.filter((item) => item.status === "in_progress")
        .length,
      resolved: requests.filter((item) => item.status === "resolved").length,
      closed: requests.filter((item) => item.status === "closed").length,
    }),
    [requests]
  )

  const visibleRequests = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    return requests.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false
      if (!normalizedQuery) return true
      const category =
        categories.find((entry) => entry.id === item.categoryId)?.name ?? ""
      const unit = units.find((entry) => entry.id === item.unitId)
      return [
        item.title,
        item.description,
        category,
        unit?.building,
        unit?.number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalizedQuery)
    })
  }, [categories, filter, query, requests, units])

  const selectedUnit = units.find((unit) => unit.id === selectedRequest?.unitId)

  const handleCreate = useCallback(
    async (input: {
      title: string
      description: string
      categoryId: string
      unitId: string | null
    }) => {
      if (!activeCondominiumId) return
      setSaving(true)
      try {
        const created = await createRequest(activeCondominiumId, input)
        await refresh()
        setSelectedRequestId(created.id)
      } finally {
        setSaving(false)
      }
    },
    [activeCondominiumId, refresh]
  )

  return {
    activeCondominium,
    activeCondominiumId,
    condominiumsLoading,
    condominiumError,
    requests,
    categories,
    activeCategories,
    units,
    members,
    loading,
    saving,
    error,
    query,
    setQuery,
    filter,
    setFilter,
    formOpen,
    setFormOpen,
    selectedRequest,
    setSelectedRequestId,
    selectedUnit,
    counts,
    visibleRequests,
    resident,
    canManage,
    refresh,
    handleCreate,
  }
}
