import { useState } from "react"
import { ChevronDown, InfoIcon, Moon, Sparkles, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip"
import { ChatPanel } from "@/components/chat/chat-panel"
import { PageBreadcrumb } from "@/components/app-shell/page-breadcrumb"
import { MemberAvatarGroup } from "@/components/app-shell/member-avatar-group"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { useTheme } from "@/components/theme-provider"
import { useCondominiumMembers } from "@/lib/members.hook"

const quickChatAgents = [
  {
    id: "rune",
    name: "Rune",
    role: "Asistente de CRM",
    color: "text-rose-500",
  },
  {
    id: "aether",
    name: "Aether",
    role: "Investigación e inteligencia de mercado",
    color: "text-fuchsia-500",
  },
  {
    id: "syntax",
    name: "Syntax",
    role: "Datos e informes",
    color: "text-teal-500",
  },
  {
    id: "theo",
    name: "Theo",
    role: "Finanzas y facturación",
    color: "text-sky-500",
  },
  {
    id: "clara",
    name: "Clara",
    role: "Éxito del cliente",
    color: "text-violet-500",
  },
]

export function AppHeader() {
  const [selectedAgent, setSelectedAgent] = useState("rune")
  const [chatPanelOpen, setChatPanelOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const { activeCondominiumId } = useCondominium()
  const { data: members = [] } = useCondominiumMembers(activeCondominiumId)
  const { theme, setTheme } = useTheme()
  const activeAgent =
    quickChatAgents.find((agent) => agent.id === selectedAgent) ??
    quickChatAgents[0]

  function toggleTheme() {
    if (theme === "dark") {
      setTheme("light")
      return
    }
    if (theme === "light") {
      setTheme("dark")
      return
    }
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    setTheme(prefersDark ? "light" : "dark")
  }

  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
      <PageBreadcrumb />

      <div className="flex items-center gap-2">
        <DropdownMenu>
          <ButtonGroup aria-label="Quick Chat">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setChatPanelOpen(true)}
            >
              <Sparkles aria-hidden="true" className="text-primary" />
              Quick Chat
            </Button>

            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Seleccionar agente de Quick Chat"
                />
              }
            >
              <ChevronDown
                aria-hidden="true"
                className="text-muted-foreground"
              />
            </DropdownMenuTrigger>
          </ButtonGroup>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2 text-[10px] tracking-wide uppercase">
                Quick Chat con
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={selectedAgent}
                onValueChange={setSelectedAgent}
              >
                {quickChatAgents.map((agent) => (
                  <DropdownMenuRadioItem
                    key={agent.id}
                    value={agent.id}
                    className="items-center py-1.5 pr-8"
                  >
                    <Sparkles aria-hidden="true" className={agent.color} />
                    <span className="grid min-w-0 gap-0.5">
                      <span className="leading-none font-medium">
                        {agent.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {agent.role}
                      </span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <ChatPanel
          open={chatPanelOpen}
          onOpenChange={setChatPanelOpen}
          agentName={activeAgent.name}
          agentRole={activeAgent.role}
        />
        <Separator orientation="vertical" />
        <MemberAvatarGroup members={members} />
        <Separator orientation="vertical" />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Cambiar tema"
                onClick={toggleTheme}
              />
            }
          >
            <Sun
              aria-hidden="true"
              className="scale-100 rotate-0 transition-transform dark:scale-0 dark:-rotate-90"
            />
            <Moon
              aria-hidden="true"
              className="absolute scale-0 rotate-90 transition-transform dark:scale-100 dark:rotate-0"
            />
          </TooltipTrigger>
          <TooltipContent>Cambiar tema (D)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Atajos de teclado"
                onClick={() => setShortcutsOpen(true)}
              />
            }
          >
            <InfoIcon aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Atajos de teclado</TooltipContent>
        </Tooltip>
      </div>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Atajos de teclado</DialogTitle>
            <DialogDescription>
              Accede rápidamente a las acciones principales.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt>Abrir configuración</dt>
              <dd>
                <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                  Ctrl+Mayús+,
                </kbd>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt>Cambiar tema claro/oscuro</dt>
              <dd>
                <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                  D
                </kbd>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt>Cerrar diálogo o menú</dt>
              <dd>
                <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs font-medium">
                  Esc
                </kbd>
              </dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  )
}
