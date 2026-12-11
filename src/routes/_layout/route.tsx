import {
  createFileRoute,
  Navigate,
  Outlet,
  useLocation,
} from "@tanstack/react-router"
import { useCallback, useEffect, useState, type CSSProperties } from "react"
import { authClient } from "@/api/auth-client"
import { AppHeader } from "@/components/app-shell/app-header"
import { AppSidebar } from "@/components/app-shell/app-sidebar"
import { CondominiumProvider } from "@/components/app-shell/condominium-context"
import { SettingsDialog } from "@/components/app-shell/settings-dialog"
import {
  SidebarDesignProvider,
  useSidebarDesign,
} from "@/components/app-shell/sidebar-design-context"
import {
  Sidebar,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { ScrollArea } from "@/components/ui/scroll-area"

const DEFAULT_SIDEBAR_WIDTH = 256

export const Route = createFileRoute("/_layout")({ component: AppLayout })

function AppLayout() {
  const width = DEFAULT_SIDEBAR_WIDTH
  const { pathname } = useLocation()
  const { data: session, isPending } = authClient.useSession()
  const [isLoading, setIsLoading] = useState(true)
  const [hasNoCondominiums, setHasNoCondominiums] = useState(false)
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)

  useEffect(() => {
    if (!session) {
      setIsLoading(false)
      setHasNoCondominiums(false)
      setIsPlatformAdmin(false)
      return
    }
    let cancelled = false
    void Promise.all([
      fetch("/api/condominiums").then(
        (response) => response.json() as Promise<{ data?: unknown[] }>
      ),
      fetch("/api/platform/me")
        .then(
          (response) =>
            response.json() as Promise<{ data?: { isPlatformAdmin?: boolean } }>
        )
        .catch(() => ({ data: { isPlatformAdmin: false } })),
    ])
      .then(([condominiumPayload, platformPayload]) => {
        if (!cancelled) {
          setHasNoCondominiums(
            !condominiumPayload.data || condominiumPayload.data.length === 0
          )
          setIsPlatformAdmin(Boolean(platformPayload.data?.isPlatformAdmin))
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [session])

  if (isPending || isLoading) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Cargando tu espacio de trabajo…
      </main>
    )
  }

  if (!session) return <Navigate to="/iniciar-sesion" />

  if (hasNoCondominiums && isPlatformAdmin && pathname !== "/plataforma") {
    return <Navigate to="/plataforma" />
  }

  if (hasNoCondominiums && !isPlatformAdmin) {
    return <Navigate to="/onboarding" />
  }

  return (
    <CondominiumProvider>
      <SidebarDesignProvider>
        <SidebarProvider
          className="relative h-dvh flex-col overflow-hidden [--app-header-height:--spacing(12)]"
          style={{ "--sidebar-width": `${width}px` } as CSSProperties}
        >
          <SidebarPanels
            user={session.user}
            isPlatformAdmin={isPlatformAdmin}
          />
        </SidebarProvider>
      </SidebarDesignProvider>
    </CondominiumProvider>
  )
}

function SidebarPanels({
  user,
  isPlatformAdmin,
}: {
  user: { name: string; email: string }
  isPlatformAdmin: boolean
}) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { isMobile, setOpenMobile } = useSidebar()
  const { mode } = useSidebarDesign()

  const openSettings = useCallback(() => {
    if (isMobile) setOpenMobile(false)
    setSettingsOpen(true)
  }, [isMobile, setOpenMobile])

  return (
    <>
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={(nextOpen) => {
          setSettingsOpen(nextOpen)
          if (!nextOpen && isMobile) setOpenMobile(false)
        }}
      />
      <header className="flex h-(--app-header-height) w-full shrink-0 items-center gap-2 border-b bg-background pr-2 pl-4">
        <SidebarTrigger className="shrink-0 md:hidden" />
        <AppHeader />
      </header>
      <div className="flex min-h-0 flex-1">
        <Sidebar
          collapsible="icon"
          variant={mode === "modern" ? "inset" : "sidebar"}
          className="top-(--app-header-height) h-auto"
        >
          <AppSidebar
            onOpenSettings={openSettings}
            user={user}
            isPlatformAdmin={isPlatformAdmin}
          />
        </Sidebar>
        <SidebarInset className="min-w-0">
          <ScrollArea className="min-h-0 flex-1">
            <Outlet />
          </ScrollArea>
        </SidebarInset>
      </div>
    </>
  )
}
