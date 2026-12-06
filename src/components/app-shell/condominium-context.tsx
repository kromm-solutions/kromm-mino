import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react"

export type Condominium = {
  id: string
  name: string
  role: "owner" | "manager" | "finance" | "security" | "resident"
}

type CondominiumContextValue = {
  condominiums: Condominium[]
  activeCondominium: Condominium | null
  activeCondominiumId: string | null
  isLoading: boolean
  error: string | null
  selectCondominium: (id: string) => void
  refreshCondominiums: () => Promise<void>
  createCondominium: (name: string) => Promise<Condominium>
  updateCondominium: (name: string) => Promise<void>
}

const STORAGE_KEY = "krommino.active-condominium"
const CondominiumContext = createContext<CondominiumContextValue | null>(null)

export function CondominiumProvider({ children }: PropsWithChildren) {
  const [condominiums, setCondominiums] = useState<Condominium[]>([])
  const [activeCondominiumId, setActiveCondominiumId] = useState<string | null>(
    null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshCondominiums = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/condominiums")
      const payload = (await response.json()) as {
        data?: Condominium[]
        error?: string
      }
      if (!response.ok || !payload.data) {
        throw new Error(
          payload.error ?? "No se pudieron cargar los condominios."
        )
      }

      setCondominiums(payload.data)
      const storedId = window.localStorage.getItem(STORAGE_KEY)
      setActiveCondominiumId((currentId) => {
        const preferredId = currentId ?? storedId
        return payload.data!.some((item) => item.id === preferredId)
          ? preferredId
          : (payload.data![0]?.id ?? null)
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar los condominios."
      )
      setCondominiums([])
      setActiveCondominiumId(null)
    } finally {
      setIsLoading(false)
      setHasLoaded(true)
    }
  }, [])

  useEffect(() => {
    void refreshCondominiums()
  }, [refreshCondominiums])

  useEffect(() => {
    if (!hasLoaded) return
    if (activeCondominiumId) {
      window.localStorage.setItem(STORAGE_KEY, activeCondominiumId)
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  }, [activeCondominiumId, hasLoaded])

  const selectCondominium = useCallback(
    (id: string) => {
      if (condominiums.some((item) => item.id === id)) {
        setActiveCondominiumId(id)
      }
    },
    [condominiums]
  )

  const createCondominium = useCallback(async (name: string) => {
    const response = await fetch("/api/condominiums", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    })
    const payload = (await response.json()) as {
      data?: Condominium
      error?: string
    }
    if (!response.ok || !payload.data) {
      throw new Error(payload.error ?? "No se pudo crear el condominio.")
    }
    const created = payload.data
    setCondominiums((current) => [created, ...current])
    setActiveCondominiumId(created.id)
    return created
  }, [])

  const updateCondominium = useCallback(
    async (name: string) => {
      if (!activeCondominiumId) {
        throw new Error("Selecciona un condominio antes de editarlo.")
      }
      const response = await fetch(
        `/api/condominiums/${encodeURIComponent(activeCondominiumId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name }),
        }
      )
      const payload = (await response.json()) as {
        data?: Condominium
        error?: string
      }
      if (!response.ok || !payload.data) {
        throw new Error(payload.error ?? "No se pudo actualizar el condominio.")
      }
      setCondominiums((current) =>
        current.map((item) =>
          item.id === payload.data!.id ? { ...item, ...payload.data } : item
        )
      )
    },
    [activeCondominiumId]
  )

  const value = useMemo<CondominiumContextValue>(
    () => ({
      condominiums,
      activeCondominium:
        condominiums.find((item) => item.id === activeCondominiumId) ?? null,
      activeCondominiumId,
      isLoading,
      error,
      selectCondominium,
      refreshCondominiums,
      createCondominium,
      updateCondominium,
    }),
    [
      activeCondominiumId,
      condominiums,
      createCondominium,
      error,
      isLoading,
      refreshCondominiums,
      selectCondominium,
      updateCondominium,
    ]
  )

  return (
    <CondominiumContext.Provider value={value}>
      {children}
    </CondominiumContext.Provider>
  )
}

export function useCondominium() {
  const context = useContext(CondominiumContext)
  if (!context) {
    throw new Error("useCondominium must be used within CondominiumProvider.")
  }
  return context
}
