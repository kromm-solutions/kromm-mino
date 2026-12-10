import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query"
import {
  createReservation,
  createReservableSpace,
  getAvailability,
  listReservationUnits,
  listReservableSpaces,
  listReservations,
  replaceReservableSchedule,
  updateReservation,
  type Availability,
  type Reservation,
  type ReservationItem,
  type ReservableSpace,
  type ReservationUnit,
  type SpacePolicyInput,
} from "./reservas-api"

export const reservasKeys = {
  all: ["reservas"] as const,
  condominium: (condominiumId: string) =>
    [...reservasKeys.all, condominiumId] as const,
  reservations: (condominiumId: string) =>
    [...reservasKeys.condominium(condominiumId), "reservations"] as const,
  spaces: (condominiumId: string) =>
    [...reservasKeys.condominium(condominiumId), "spaces"] as const,
  units: (condominiumId: string) =>
    [...reservasKeys.condominium(condominiumId), "units"] as const,
  availability: (
    condominiumId: string,
    spaceId: string,
    from: string,
    to: string
  ) =>
    [
      ...reservasKeys.condominium(condominiumId),
      "availability",
      spaceId,
      from,
      to,
    ] as const,
} as const

type QueryConfig<
  T,
  TQueryKey extends readonly unknown[] = readonly unknown[],
> = Omit<UseQueryOptions<T, Error, T, TQueryKey>, "queryKey" | "queryFn">

const RESERVAS_STALE_TIME = 1000 * 60 * 5

export function useReservationsQuery(
  condominiumId: string | undefined,
  config: QueryConfig<ReservationItem[]> = {}
) {
  return useQuery<ReservationItem[], Error>({
    queryKey: reservasKeys.reservations(condominiumId ?? ""),
    queryFn: () => {
      if (!condominiumId) {
        throw new Error("Se requiere el ID del condominio")
      }
      return listReservations(condominiumId)
    },
    enabled: Boolean(condominiumId),
    staleTime: RESERVAS_STALE_TIME,
    ...config,
  })
}

export function useReservableSpacesQuery(
  condominiumId: string | undefined,
  config: QueryConfig<ReservableSpace[]> = {}
) {
  return useQuery<ReservableSpace[], Error>({
    queryKey: reservasKeys.spaces(condominiumId ?? ""),
    queryFn: () => {
      if (!condominiumId) {
        throw new Error("Se requiere el ID del condominio")
      }
      return listReservableSpaces(condominiumId)
    },
    enabled: Boolean(condominiumId),
    staleTime: RESERVAS_STALE_TIME,
    ...config,
  })
}

export function useReservationUnitsQuery(
  condominiumId: string | undefined,
  config: QueryConfig<ReservationUnit[]> = {}
) {
  return useQuery<ReservationUnit[], Error>({
    queryKey: reservasKeys.units(condominiumId ?? ""),
    queryFn: () => {
      if (!condominiumId) {
        throw new Error("Se requiere el ID del condominio")
      }
      return listReservationUnits(condominiumId)
    },
    enabled: Boolean(condominiumId),
    staleTime: RESERVAS_STALE_TIME,
    ...config,
  })
}

export function useAvailabilityQuery(
  condominiumId: string | undefined,
  spaceId: string | undefined,
  from: string | undefined,
  to: string | undefined,
  config: QueryConfig<Availability> = {}
) {
  return useQuery<Availability, Error>({
    queryKey: reservasKeys.availability(
      condominiumId ?? "",
      spaceId ?? "",
      from ?? "",
      to ?? ""
    ),
    queryFn: () => {
      if (!condominiumId || !spaceId || !from || !to) {
        throw new Error("Faltan parámetros para consultar la disponibilidad")
      }
      return getAvailability(condominiumId, spaceId, from, to)
    },
    enabled: Boolean(condominiumId && spaceId && from && to),
    staleTime: RESERVAS_STALE_TIME,
    ...config,
  })
}

type UpdateReservationInput = {
  reservationId: string
  status: "approved" | "rejected" | "cancelled"
  reviewNote?: string
}

export function useUpdateReservationMutation(condominiumId: string) {
  const queryClient = useQueryClient()
  return useMutation<Reservation, Error, UpdateReservationInput>({
    mutationFn: ({ reservationId, status, reviewNote }) =>
      updateReservation(condominiumId, reservationId, {
        status,
        ...(reviewNote ? { reviewNote } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reservasKeys.reservations(condominiumId),
      })
    },
  })
}

type CreateReservationInput = {
  spaceId: string
  unitId: string
  startAt: string
  endAt: string
  attendeeCount: number
  acceptedPolicyVersion: number
  acceptTerms: true
  note?: string | null
}

export function useCreateReservationMutation(condominiumId: string) {
  const queryClient = useQueryClient()
  return useMutation<Reservation, Error, CreateReservationInput>({
    mutationFn: (input) => createReservation(condominiumId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reservasKeys.reservations(condominiumId),
      })
      void queryClient.invalidateQueries({
        queryKey: reservasKeys.spaces(condominiumId),
      })
    },
  })
}

export function useCreateReservableSpaceMutation(condominiumId: string) {
  const queryClient = useQueryClient()
  return useMutation<
    { space: ReservableSpace },
    Error,
    { name: string; description: string | null; policy: SpacePolicyInput }
  >({
    mutationFn: (input) => createReservableSpace(condominiumId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reservasKeys.spaces(condominiumId),
      })
    },
  })
}

export function useReplaceReservableScheduleMutation(
  condominiumId: string,
  spaceId: string
) {
  const queryClient = useQueryClient()
  return useMutation<
    unknown,
    Error,
    {
      days: Array<{
        dayOfWeek: number
        mode: "closed" | "available"
        opensAt?: string | null
        closesAt?: string | null
        blocks?: Array<{ opensAt: string; closesAt: string }>
      }>
    }
  >({
    mutationFn: ({ days }) =>
      replaceReservableSchedule(condominiumId, spaceId, days),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reservasKeys.spaces(condominiumId),
      })
    },
  })
}
