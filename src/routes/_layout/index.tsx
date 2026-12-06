import { createFileRoute } from "@tanstack/react-router"
import { DashboardPage } from "@/components/app-shell/dashboard-page"

export const Route = createFileRoute("/_layout/")({ component: DashboardPage })
