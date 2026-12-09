import { describe, expect, it } from "vitest"
import {
  createInvitationSchema,
  invitationIdSchema,
  invitationTokenSchema,
} from "../validation"

describe("invitations validation schemas", () => {
  it("trims and lowercases email when validating invitations", () => {
    const parsed = createInvitationSchema.safeParse({
      email: "  RESIDENTE@Condo.CR  ",
      role: "resident",
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.email).toBe("residente@condo.cr")
    }
  })

  it("rejects malformed email addresses and unsupported roles", () => {
    expect(
      createInvitationSchema.safeParse({
        email: "not-an-email",
        role: "resident",
      }).success
    ).toBe(false)
    expect(
      createInvitationSchema.safeParse({
        email: "persona@condo.cr",
        role: "superadmin",
      }).success
    ).toBe(false)
  })

  it("validates invitation tokens and UUID identifiers", () => {
    expect(
      invitationTokenSchema.safeParse({ token: "a".repeat(40) }).success
    ).toBe(true)
    expect(invitationTokenSchema.safeParse({ token: "short" }).success).toBe(
      false
    )
    expect(
      invitationIdSchema.safeParse("11111111-1111-4111-8111-111111111111")
        .success
    ).toBe(true)
    expect(invitationIdSchema.safeParse("invalid-uuid").success).toBe(false)
  })
})
