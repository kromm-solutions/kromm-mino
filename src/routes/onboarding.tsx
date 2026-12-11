import { createFileRoute, Navigate } from "@tanstack/react-router"
import { Building2, LogOut } from "lucide-react"
import { authClient } from "@/services/auth-client"
import { CondominiumProvider } from "@/components/app-shell/condominium-context"
import { CondominiumSetup } from "@/components/app-shell/condominium-setup"
import { Button } from "@/components/ui/button"

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
})

function OnboardingPage() {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        Cargando tu sesión…
      </main>
    )
  }

  if (!session) return <Navigate to="/iniciar-sesion" />

  return (
    <CondominiumProvider>
      <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
        <div className="grid w-full max-w-xl gap-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-heading text-lg font-semibold">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Building2 aria-hidden="true" className="size-5" />
              </span>
              Krommmino
            </div>
            <div className="flex items-center gap-2">
              <span className="max-w-48 truncate text-xs text-muted-foreground">
                {session.user.email}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  void authClient.signOut().then(() => {
                    window.location.assign("/iniciar-sesion")
                  })
                }}
              >
                <LogOut aria-hidden="true" />
                Salir
              </Button>
            </div>
          </header>
          <CondominiumSetup />
        </div>
      </main>
    </CondominiumProvider>
  )
}
