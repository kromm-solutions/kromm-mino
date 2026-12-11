import { Monitor, Moon, PanelLeft, PanelRight, Sun } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { useSidebarDesign } from "@/components/app-shell/sidebar-design-context"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"

const themeOptions = [
  {
    value: "system",
    label: "Sistema",
    description: "Sigue el tema de tu dispositivo.",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Claro",
    description: "Usa una apariencia clara.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Oscuro",
    description: "Usa una apariencia oscura.",
    icon: Moon,
  },
] as const

const designOptions = [
  {
    value: "classic",
    label: "Clásico",
    description: "Barra lateral integrada al borde de la ventana.",
    icon: PanelLeft,
  },
  {
    value: "modern",
    label: "Moderno",
    description: "Barra lateral inset con esquinas redondeadas.",
    icon: PanelRight,
  },
] as const

export function GeneralSettings() {
  const { theme, setTheme } = useTheme()
  const { mode, setMode } = useSidebarDesign()

  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <FramePanel>
          <FrameTitle>Apariencia</FrameTitle>
          <FrameDescription className="mt-1">
            Elige cómo se muestra Krommino en este dispositivo.
          </FrameDescription>
        </FramePanel>
        <FramePanel className="grid gap-2 sm:grid-cols-3">
          {themeOptions.map(({ value, label, description, icon: Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="appearance"
                value={value}
                checked={theme === value}
                onChange={() => setTheme(value)}
                className="sr-only"
              />
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span className="grid gap-1">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">
                  {description}
                </span>
              </span>
            </label>
          ))}
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel>
          <FrameTitle>Diseño del espacio</FrameTitle>
          <FrameDescription className="mt-1">
            Elige cómo se integra la barra lateral al panel.
          </FrameDescription>
        </FramePanel>
        <FramePanel className="grid gap-2 sm:grid-cols-2">
          {designOptions.map(({ value, label, description, icon: Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="sidebar-design"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span className="grid gap-1">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">
                  {description}
                </span>
              </span>
            </label>
          ))}
        </FramePanel>
      </Frame>
    </div>
  )
}
