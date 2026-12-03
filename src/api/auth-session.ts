import type { auth } from "@server/auth/better-auth"

export type AuthSession = typeof auth.$Infer.Session

export async function getSession(
  request: Request
): Promise<AuthSession | null> {
  const { auth } = await import("@server/auth/better-auth")
  return auth.api.getSession({ headers: request.headers })
}
