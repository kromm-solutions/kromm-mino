import { createContext, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"

export type SidebarDesignMode = "classic" | "modern"

const STORAGE_KEY = "krommino-sidebar-design"

const SidebarDesignContext = createContext<{
  mode: SidebarDesignMode
  setMode: (mode: SidebarDesignMode) => void
} | null>(null)

export function SidebarDesignProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<SidebarDesignMode>("classic")
  const [storageReady, setStorageReady] = useState(false)

  useEffect(() => {
    try {
      setMode(
        window.localStorage.getItem(STORAGE_KEY) === "modern"
          ? "modern"
          : "classic"
      )
    } catch {
      // Keep the default appearance when browser storage is unavailable.
    }
    setStorageReady(true)
  }, [])

  useEffect(() => {
    if (!storageReady) return
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // The preference remains active for this session if storage is unavailable.
    }
  }, [mode, storageReady])

  return (
    <SidebarDesignContext.Provider value={{ mode, setMode }}>
      {children}
    </SidebarDesignContext.Provider>
  )
}

export function useSidebarDesign() {
  const context = useContext(SidebarDesignContext)
  if (!context) {
    throw new Error(
      "useSidebarDesign must be used within a SidebarDesignProvider."
    )
  }
  return context
}
