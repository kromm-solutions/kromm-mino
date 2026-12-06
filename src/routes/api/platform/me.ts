import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError } from "@/api/http"
import { isPlatformAdmin } from "@server/modules/plans/service"

export const Route = createFileRoute("/api/platform/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const platformAdmin = await isPlatformAdmin(session.user.id)
        return Response.json({ data: { isPlatformAdmin: platformAdmin } })
      },
    },
  },
})
