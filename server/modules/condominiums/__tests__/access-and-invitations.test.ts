import { describe, expect, it } from "vitest"
import {
  canAccessCaseGroup,
  canAccessFinancialData,
  canAccessSecurityData,
  canManageCondominium,
  eligibleCaseAssigneeRoles,
} from "../access"
import {
  createInvitationSchema,
  invitationTokenSchema,
} from "@server/modules/invitations/validation"

describe("condominium RBAC & invitation validation", () => {
  it("enforces role boundaries for administration, finance, security, and residents", () => {
    expect(canManageCondominium("owner")).toBe(true)
    expect(canManageCondominium("manager")).toBe(true)
    expect(canManageCondominium("finance")).toBe(false)
    expect(canManageCondominium("resident")).toBe(false)

    expect(canAccessFinancialData("finance")).toBe(true)
    expect(canAccessFinancialData("security")).toBe(false)
    expect(canAccessSecurityData("security")).toBe(true)
    expect(canAccessSecurityData("finance")).toBe(false)
  })

  it("isolates internal and group-scoped service requests", () => {
    expect(canAccessCaseGroup("resident", "administration", false)).toBe(true)
    expect(canAccessCaseGroup("resident", "administration", true)).toBe(false)
    expect(canAccessCaseGroup("finance", "finance", true)).toBe(true)
    expect(canAccessCaseGroup("finance", "security", false)).toBe(false)
    expect(canAccessCaseGroup("security", "all", true)).toBe(true)
    expect(eligibleCaseAssigneeRoles("finance")).toEqual([
      "owner",
      "manager",
      "finance",
    ])
  })

  it("normalizes invitation emails and validates minimum token length", () => {
    const parsed = createInvitationSchema.safeParse({
      email: "  RESIDENTE@Ejemplo.COM ",
      role: "resident",
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.email).toBe("residente@ejemplo.com")
    }

    expect(invitationTokenSchema.safeParse({ token: "short" }).success).toBe(
      false
    )
    expect(
      invitationTokenSchema.safeParse({ token: "a".repeat(48) }).success
    ).toBe(true)
  })
})
