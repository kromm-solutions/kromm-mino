import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import {
  isPlatformAdmin,
  listPlatformOverview,
} from "@server/modules/plans/service"

export const Route = createFileRoute("/api/platform/overview")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        if (!(await isPlatformAdmin(session.user.id))) {
          return jsonError("Platform administrator access required.", 403)
        }

        const overview = await listPlatformOverview()
        return Response.json({ data: overview })
      },
    },
  },
})
