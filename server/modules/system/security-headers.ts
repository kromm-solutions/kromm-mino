const BASE_SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
]

/** Applies baseline HTTP security headers without overwriting route-specific overrides. */
export function applySecurityHeaders(
  response: Response,
  request: Request
): Response {
  const headers = new Headers(response.headers)

  for (const [name, value] of BASE_SECURITY_HEADERS) {
    if (!headers.has(name)) {
      headers.set(name, value)
    }
  }

  const forwardedProto = request.headers.get("x-forwarded-proto")
  const isHttps =
    request.url.startsWith("https://") ||
    forwardedProto?.split(",")[0]?.trim() === "https"
  if (isHttps && !headers.has("Strict-Transport-Security")) {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    )
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
