import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  listReservableSpaces,
  listReservationUnits,
  listReservations,
  updateReservation,
  type ReservationItem,
  type ReservableSpace,
  type ReservationUnit,
} from "../services/reservas-api"
import {
  isReservationManager,
  reservationMatches,
  type ReservationStatusFilter,
} from "../types/reservations-model"

export function useReservationsController() {
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [spaces, setSpaces] = useState<ReservableSpace[]>([])
  const [units, setUnits] = useState<ReservationUnit[]>([])
  const [status, setStatus] = useState<ReservationStatusFilter>("all")
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [spaceManagementOpen, setSpaceManagementOpen] = useState(false)
  const requestSequence = useRef(0)

  const canManage = isReservationManager(activeCondominium?.role)
  const canUse = canManage || activeCondominium?.role === "resident"

  const refresh = useCallback(
    async (quiet = false) => {
      const sequence = ++requestSequence.current
      if (!activeCondominiumId || !canUse) {
        setReservations([])
        setSpaces([])
        setUnits([])
        setIsLoading(false)
        return
      }
      if (quiet) setIsRefreshing(true)
      else setIsLoading(true)
      setError(null)
      try {
        const [reservationData, spaceData, unitData] = await Promise.all([
          listReservations(activeCondominiumId),
          listReservableSpaces(activeCondominiumId),
          listReservationUnits(activeCondominiumId),
        ])
        if (sequence !== requestSequence.current) return
        setReservations(reservationData)
        setSpaces(spaceData)
        setUnits(unitData)
      } catch (cause) {
        if (sequence !== requestSequence.current) return
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar las reservas."
        )
      } finally {
        if (sequence === requestSequence.current) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    },
    [activeCondominiumId, canUse]
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filtered = useMemo(
    () =>
      reservations.filter(
        (item) =>
          (status === "all" || item.reservation.status === status) &&
          reservationMatches(item, search)
      ),
    [reservations, search, status]
  )

  const counts = useMemo(
    () => ({
      all: reservations.length,
      pending: reservations.filter(
        (item) => item.reservation.status === "pending"
      ).length,
      approved: reservations.filter(
        (item) => item.reservation.status === "approved"
      ).length,
      completed: reservations.filter(
        (item) => item.reservation.status === "completed"
      ).length,
    }),
    [reservations]
  )

  async function handleUpdate(
    reservationId: string,
    nextStatus: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) {
    if (!activeCondominiumId) return
    await updateReservation(activeCondominiumId, reservationId, {
      status: nextStatus,
      ...(reviewNote ? { reviewNote } : {}),
    })
    await refresh(true)
  }

  return {
    activeCondominium,
    activeCondominiumId,
    reservations,
    spaces,
    units,
    status,
    setStatus,
    search,
    setSearch,
    isLoading,
    isRefreshing,
    error,
    requestOpen,
    setRequestOpen,
    spaceManagementOpen,
    setSpaceManagementOpen,
    canManage,
    canUse,
    refresh,
    filtered,
    counts,
    handleUpdate,
  }
}
