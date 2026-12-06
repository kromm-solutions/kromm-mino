import { createFileRoute } from "@tanstack/react-router"
import { AuthPage } from "@/components/auth/auth-page"

export const Route = createFileRoute("/iniciar-sesion")({
  component: AuthPage,
})
