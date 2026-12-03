import { createFileRoute, Outlet } from "@tanstack/react-router"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { cn } from "cn"
import { AppHeader } from "@/components/app-shell/app-header"
import { AppSidebar } from "@/components/app-shell/app-sidebar"
import {
  Sidebar,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

const DEFAULT_SIDEBAR_WIDTH = 256
const MIN_SIDEBAR_WIDTH = 200
const MAX_SIDEBAR_WIDTH = 420
const SIDEBAR_HOVER_CLOSE_DELAY = 180

export const Route = createFileRoute("/_layout")({ component: AppLayout })

function useSidebarPreview(enabled: boolean) {
  const [isPreviewing, setIsPreviewing] = useState(false)
  const closeTimer = useRef<number | undefined>(undefined)
  const previewing = enabled && isPreviewing

  const cancelClose = useCallback(() => {
    window.clearTimeout(closeTimer.current)
  }, [])

  const close = useCallback(() => {
    cancelClose()
    setIsPreviewing(false)
  }, [cancelClose])

  useEffect(() => cancelClose, [cancelClose])

  useEffect(() => {
    if (!enabled) close()
  }, [close, enabled])

  useEffect(() => {
    if (!previewing) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close()
    }

    window.addEventListener("keydown", handleEscape)
    return () => window.removeEventListener("keydown", handleEscape)
  }, [close, previewing])

  function enterTrigger(event: ReactPointerEvent) {
    if (
      !enabled ||
      event.pointerType !== "mouse" ||
      !window.matchMedia("(min-width: 768px)").matches
    )
      return

    cancelClose()
    setIsPreviewing(true)
  }

  function leavePreview(event: ReactPointerEvent) {
    if (!previewing || event.pointerType !== "mouse") return

    cancelClose()
    closeTimer.current = window.setTimeout(close, SIDEBAR_HOVER_CLOSE_DELAY)
  }

  return { previewing, enterTrigger, cancelClose, leavePreview }
}

function AppLayout() {
  const [width, setWidth] = useState(DEFAULT_SIDEBAR_WIDTH)

  return (
    <SidebarProvider
      className="relative h-dvh overflow-hidden"
      style={{ "--sidebar-width": `${width}px` } as CSSProperties}
    >
      <SidebarPanels width={width} onWidthChange={setWidth} />
    </SidebarProvider>
  )
}

function SidebarPanels({
  width,
  onWidthChange,
}: {
  width: number
  onWidthChange: (width: number) => void
}) {
  const drag = useRef<{ x: number; width: number } | null>(null)
  const { open, isMobile } = useSidebar()
  const preview = useSidebarPreview(!isMobile && !open)

  const resize = useCallback(
    (next: number) =>
      onWidthChange(
        Math.round(
          Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, next))
        )
      ),
    [onWidthChange]
  )

  return (
    <>
      <Sidebar
        collapsible="offcanvas"
        data-sidebar-preview={preview.previewing || undefined}
        inert={!open && !preview.previewing}
        className={cn(
          "transition-[left,right]",
          preview.previewing &&
            "shadow-lg data-[side=left]:group-data-[collapsible=offcanvas]:left-0"
        )}
        onPointerEnter={preview.cancelClose}
        onPointerLeave={preview.leavePreview}
      >
        <AppSidebar />
        <SidebarRail
          role="separator"
          aria-orientation="vertical"
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={MAX_SIDEBAR_WIDTH}
          aria-valuenow={width}
          aria-label="Redimensionar barra lateral"
          aria-valuetext={`${width} píxeles`}
          title="Arrastra para redimensionar"
          tabIndex={0}
          className="touch-none in-data-[side=left]:cursor-col-resize"
          onPointerDown={(event) => {
            if (event.button !== 0) return
            drag.current = { x: event.clientX, width }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            const start = drag.current
            if (
              !start ||
              !event.currentTarget.hasPointerCapture(event.pointerId)
            )
              return
            resize(start.width + event.clientX - start.x)
          }}
          onLostPointerCapture={() => {
            drag.current = null
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") resize(width - 16)
            else if (event.key === "ArrowRight") resize(width + 16)
            else if (event.key === "Home") resize(MIN_SIDEBAR_WIDTH)
            else if (event.key === "End") resize(MAX_SIDEBAR_WIDTH)
            else return
            event.preventDefault()
          }}
          onClick={(event) => event.preventDefault()}
        />
      </Sidebar>
      <SidebarTrigger
        className="absolute top-2.5 left-3 z-20"
        aria-label="Alternar barra lateral"
        onPointerEnter={preview.enterTrigger}
        onPointerLeave={preview.leavePreview}
      />
      <SidebarInset>
        <header className="h-12 shrink-0 border-b">
          <div className="mx-auto flex h-full w-full max-w-6xl items-center px-4 sm:px-6 lg:px-8">
            <AppHeader />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </SidebarInset>
    </>
  )
}
