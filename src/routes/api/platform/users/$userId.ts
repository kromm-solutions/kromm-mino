import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  isPlatformAdmin,
  updateUserPlatformAdmin,
} from "@server/modules/plans/service"
import { updateUserPlatformAdminSchema } from "@server/modules/plans/validation"

export const Route = createFileRoute("/api/platform/users/$userId")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!params.userId.trim()) {
          return jsonError("User not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)
        if (!(await isPlatformAdmin(session.user.id))) {
          return jsonError("Platform administrator access required.", 403)
        }

        const body = await parseJsonBody(request, updateUserPlatformAdminSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid user payload.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await updateUserPlatformAdmin(
          params.userId,
          session.user.id,
          body.data.isPlatformAdmin
        )
        if (result.kind === "not-found") {
          return jsonError("User not found.", 404)
        }
        if (result.kind === "cannot-self-demote") {
          return jsonError(
            "No puedes quitarte tu propio permiso de administrador de plataforma.",
            409
          )
        }
        if (result.kind === "last-platform-admin") {
          return jsonError(
            "Debe existir al menos un administrador de plataforma.",
            409
          )
        }
        return Response.json({ data: result.user })
      },
    },
  },
})
