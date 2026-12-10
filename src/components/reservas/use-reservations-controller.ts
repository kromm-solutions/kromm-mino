import { useCallback, useMemo, useState } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  useReservationsQuery,
  useReservableSpacesQuery,
  useReservationUnitsQuery,
  useUpdateReservationMutation,
} from "./reservas-queries"
import {
  isReservationManager,
  reservationMatches,
  type ReservationStatusFilter,
} from "./reservations-model"

export function useReservationsController() {
  const { activeCondominium, activeCondominiumId } = useCondominium()
  const [status, setStatus] = useState<ReservationStatusFilter>("all")
  const [search, setSearch] = useState("")
  const [requestOpen, setRequestOpen] = useState(false)
  const [spaceManagementOpen, setSpaceManagementOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canManage = isReservationManager(activeCondominium?.role)
  const canUse = canManage || activeCondominium?.role === "resident"
  const enabled = Boolean(activeCondominiumId && canUse)

  const reservationsQuery = useReservationsQuery(activeCondominiumId ?? "", {
    enabled,
  })
  const spacesQuery = useReservableSpacesQuery(activeCondominiumId ?? "", {
    enabled,
  })
  const unitsQuery = useReservationUnitsQuery(activeCondominiumId ?? "", {
    enabled,
  })
  const updateMutation = useUpdateReservationMutation(activeCondominiumId ?? "")

  const isLoading =
    reservationsQuery.isLoading || spacesQuery.isLoading || unitsQuery.isLoading
  const isRefreshing =
    reservationsQuery.isFetching ||
    spacesQuery.isFetching ||
    unitsQuery.isFetching
  const queryError =
    reservationsQuery.error?.message ??
    spacesQuery.error?.message ??
    unitsQuery.error?.message ??
    null

  const reservations = reservationsQuery.data ?? []
  const spaces = spacesQuery.data ?? []
  const units = unitsQuery.data ?? []

  const refresh = useCallback(async () => {
    if (!enabled) return
    setError(null)
    try {
      await Promise.all([
        reservationsQuery.refetch(),
        spacesQuery.refetch(),
        unitsQuery.refetch(),
      ])
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron actualizar las reservas."
      )
    }
  }, [enabled, reservationsQuery, spacesQuery, unitsQuery])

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
    await updateMutation.mutateAsync({
      reservationId,
      status: nextStatus,
      ...(reviewNote ? { reviewNote } : {}),
    })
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
    error: queryError ?? error,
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
