import { createFileRoute, Outlet } from "@tanstack/react-router"
import { useCallback, useRef, useState, type CSSProperties } from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"

const DEFAULT_SIDEBAR_WIDTH = 256
const MIN_SIDEBAR_WIDTH = 200
const MAX_SIDEBAR_WIDTH = 420

export const Route = createFileRoute("/_layout")({ component: AppLayout })

function AppLayout() {
  const [width, setWidth] = useState(DEFAULT_SIDEBAR_WIDTH)
  const drag = useRef<{ x: number; width: number } | null>(null)

  const resize = useCallback(
    (next: number) =>
      setWidth(
        Math.round(
          Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, next))
        )
      ),
    []
  )

  return (
    <SidebarProvider
      className="relative h-dvh overflow-hidden"
      style={{ "--sidebar-width": `${width}px` } as CSSProperties}
    >
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="h-12 shrink-0 justify-center px-3 py-0" />
        <SidebarContent />
        <SidebarFooter className="h-11 shrink-0 border-t" />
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
            if (!start || !event.currentTarget.hasPointerCapture(event.pointerId))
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
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-12 items-center px-3">
        <SidebarTrigger
          className="pointer-events-auto"
          aria-label="Alternar barra lateral"
        />
      </header>
      <SidebarInset className="pt-12">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}