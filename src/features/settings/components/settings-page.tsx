import { useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { SettingsSection } from "@/components/app-shell/settings-dialog-panels"
import { settingsSections } from "@/components/app-shell/settings-sections"
import { Button, buttonVariants } from "@/components/ui/button"

export function SettingsPage() {
  const [activeSection, setActiveSection] = useState<
    (typeof settingsSections)[number]
  >(settingsSections[0])
  const contentRef = useRef<HTMLElement>(null)

  return (
    <div className="flex h-dvh min-w-0 flex-col bg-background md:flex-row">
      <aside className="flex shrink-0 flex-col gap-2 border-b bg-sidebar p-3 text-sidebar-foreground md:w-56 md:overflow-y-auto md:border-r md:border-b-0">
        <Link
          to="/"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "self-start",
          })}
        >
          <ArrowLeft aria-hidden="true" />
          Volver a la aplicación
        </Link>
        <h1 className="px-2 font-heading text-lg font-semibold">Ajustes</h1>
        <nav
          aria-label="Secciones de ajustes"
          className="flex gap-1 overflow-x-auto p-1 md:flex-col"
        >
          {settingsSections.map((section) => {
            const { icon: Icon, label, value } = section
            const isActive = activeSection.value === value

            return (
              <Button
                key={value}
                type="button"
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={isActive}
                className="shrink-0 justify-start"
                onClick={() => {
                  setActiveSection(section)
                  contentRef.current?.scrollTo({ top: 0 })
                }}
              >
                <Icon aria-hidden="true" />
                {label}
              </Button>
            )
          })}
        </nav>
      </aside>
      <main ref={contentRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl">
          <SettingsSection
            key={activeSection.value}
            section={activeSection}
            active
          />
        </div>
      </main>
    </div>
  )
}
