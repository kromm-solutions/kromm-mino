import { createFileRoute } from "@tanstack/react-router"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import { acceptCondominiumInvitation } from "@server/modules/invitations/service"
import { invitationTokenSchema } from "@server/modules/invitations/validation"

export const Route = createFileRoute("/api/invitations/accept")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const body = await parseJsonBody(request, invitationTokenSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid invitation token.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await acceptCondominiumInvitation(
          body.data.token,
          session.user.id,
          session.user.email
        )
        if (result.kind === "not-found") {
          return jsonError("Invitation not found or no longer active.", 404)
        }
        if (result.kind === "expired") {
          return jsonError("This invitation has expired.", 410)
        }
        if (result.kind === "email-mismatch") {
          return jsonError(
            "Sign in with the email address that received the invitation.",
            403
          )
        }
        if (result.kind === "already-member") {
          return jsonError(
            "This account already belongs to the condominium.",
            409
          )
        }
        return Response.json({ data: { condominiumId: result.condominiumId } })
      },
    },
  },
})
