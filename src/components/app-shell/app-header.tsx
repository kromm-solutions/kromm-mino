import { Moon, Search, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { PageBreadcrumb } from "@/components/app-shell/page-breadcrumb"
import { MemberAvatarGroup } from "@/components/app-shell/member-avatar-group"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { useTheme } from "@/components/theme-provider"
import { useCondominiumMembers } from "@/lib/members.hook"

export function AppHeader({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const { activeCondominiumId } = useCondominium()
  const { data: members = [] } = useCondominiumMembers(activeCondominiumId)
  const { theme, setTheme } = useTheme()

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

      <div className="flex shrink-0 items-center gap-2">
        {onOpenSearch && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="md:hidden"
                  aria-label="Buscar en Krommmino"
                  onClick={onOpenSearch}
                />
              }
            >
              <Search aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>Buscar (Ctrl+K)</TooltipContent>
          </Tooltip>
        )}
        {members.length > 0 && (
          <>
            <MemberAvatarGroup members={members} />
            <Separator orientation="vertical" className="h-4" />
          </>
        )}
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
          <TooltipContent>Cambiar tema</TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
