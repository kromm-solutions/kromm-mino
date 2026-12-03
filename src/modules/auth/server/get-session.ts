import type { auth } from "./auth"

export type AuthSession = typeof auth.$Infer.Session

export async function getSession(
  request: Request
): Promise<AuthSession | null> {
  const { auth } = await import("./auth")
  return auth.api.getSession({ headers: request.headers })
}
