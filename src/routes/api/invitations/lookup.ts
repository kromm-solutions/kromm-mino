import { createFileRoute } from "@tanstack/react-router"
import { jsonError, parseJsonBody } from "@/api/http"
import { getPublicInvitation } from "@server/modules/invitations/service"
import { invitationTokenSchema } from "@server/modules/invitations/validation"

export const Route = createFileRoute("/api/invitations/lookup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await parseJsonBody(request, invitationTokenSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid invitation token.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await getPublicInvitation(body.data.token)
        if (result.kind === "expired") {
          return jsonError("This invitation has expired.", 410)
        }
        if (result.kind === "not-found") {
          return jsonError("Invitation not found or no longer active.", 404)
        }
        return Response.json({ data: result.invitation })
      },
    },
  },
})
