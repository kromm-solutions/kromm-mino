import { describe, expect, it } from "vitest"
import { applySecurityHeaders } from "../security-headers"

describe("HTTP security headers", () => {
  it("sets standard security headers on responses without overriding custom values", () => {
    const original = new Response("ok", {
      status: 200,
      headers: { "X-Frame-Options": "SAMEORIGIN" },
    })
    const secured = applySecurityHeaders(
      original,
      new Request("http://localhost:3000/api/health")
    )

    expect(secured.headers.get("X-Content-Type-Options")).toBe("nosniff")
    expect(secured.headers.get("X-Frame-Options")).toBe("SAMEORIGIN")
    expect(secured.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    )
    expect(secured.headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()"
    )
    expect(secured.headers.get("Cross-Origin-Opener-Policy")).toBe(
      "same-origin"
    )
    expect(secured.headers.get("Strict-Transport-Security")).toBeNull()
  })

  it("emits Strict-Transport-Security when served over HTTPS", () => {
    const secured = applySecurityHeaders(
      new Response("ok"),
      new Request("https://krommino.example.com/", {
        headers: { "x-forwarded-proto": "https" },
      })
    )
    expect(secured.headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains"
    )
  })
})
