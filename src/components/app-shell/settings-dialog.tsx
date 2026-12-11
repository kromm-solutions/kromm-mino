import { useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { ChevronLeft, ChevronRight } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { SettingsDialogNavigation } from "./settings-dialog-navigation"
import { SettingsDialogPanels } from "./settings-dialog-panels"
import { settingsSections, type SettingsSectionId } from "./settings-sections"

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(
    settingsSections[0].value
  )
  const scrollRef = useRef<HTMLDivElement>(null)
  const tabsScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [activeSection])

  function updateTabsScroll() {
    const el = tabsScrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 1)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }

  function scrollTabs(direction: -1 | 1) {
    const el = tabsScrollRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.6, behavior: "smooth" })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-0 left-0 grid h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none p-0 sm:max-w-none md:top-1/2 md:left-1/2 md:h-[min(44rem,calc(100dvh-2rem))] md:w-[min(64rem,calc(100vw-2rem))] md:max-w-none md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-3 pr-12 md:pl-6">
          <div className="flex flex-col gap-1">
            <DialogTitle>Ajustes</DialogTitle>
            <DialogDescription>
              Configuración del condominio y sus operaciones.
            </DialogDescription>
          </div>
          <Link
            to="/configuracion"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Abrir página de ajustes
          </Link>
        </header>
        <SidebarProvider className="h-full min-h-0 w-full items-stretch gap-0">
          <Sidebar
            collapsible="none"
            className="hidden h-full w-56 shrink-0 border-r bg-muted/20 md:flex"
          >
            <SidebarContent>
              <SidebarGroup className="p-3">
                <SidebarGroupContent>
                  <SidebarMenu className="gap-1">
                    <SettingsDialogNavigation
                      activeSection={activeSection}
                      onSectionChange={setActiveSection}
                    />
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <Tabs
              value={activeSection}
              onValueChange={(value) =>
                setActiveSection(value as SettingsSectionId)
              }
              className="flex h-full min-h-0 min-w-0 flex-col gap-0"
            >
              <div className="relative shrink-0 border-b md:hidden">
                {canScrollLeft && (
                  <div className="absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-background from-60% to-transparent pr-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label="Ver secciones anteriores"
                      onClick={() => scrollTabs(-1)}
                    >
                      <ChevronLeft />
                    </Button>
                  </div>
                )}
                <div
                  ref={(el) => {
                    tabsScrollRef.current = el
                    if (el) updateTabsScroll()
                  }}
                  onScroll={updateTabsScroll}
                  className="[scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
                >
                  <TabsList
                    variant="line"
                    className="w-max min-w-full flex-nowrap justify-start gap-1 px-3 py-1"
                  >
                    {settingsSections.map(({ value, label }) => (
                      <TabsTrigger
                        key={value}
                        value={value}
                        className="flex-none px-3 whitespace-nowrap"
                      >
                        {label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
                {canScrollRight && (
                  <div className="absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-background from-60% to-transparent pl-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label="Ver más secciones"
                      onClick={() => scrollTabs(1)}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                )}
              </div>
              <div
                ref={scrollRef}
                className="min-h-0 min-w-0 flex-1 overflow-y-auto"
              >
                <SettingsDialogPanels
                  activeSection={activeSection}
                  open={open}
                />
              </div>
            </Tabs>
          </main>
        </SidebarProvider>
      </DialogContent>
    </Dialog>
  )
}
