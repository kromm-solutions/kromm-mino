import { describe, expect, it } from "vitest"
import {
  createRequestCategorySchema,
  createRequestCommentSchema,
  createRequestSchema,
  updateRequestCategorySchema,
  updateRequestSchema,
} from "../validation"

describe("requests validation schemas", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111"

  it("trims valid createRequest input and allows nullable unitId", () => {
    const parsed = createRequestSchema.safeParse({
      title: "  Fuga en bomba principal  ",
      description: "  Se detectó pérdida de presión desde esta mañana.  ",
      categoryId: validUuid,
      unitId: null,
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.title).toBe("Fuga en bomba principal")
      expect(parsed.data.unitId).toBeNull()
    }
  })

  it("normalizes assigneeEmail before validating email format", () => {
    const parsed = updateRequestSchema.safeParse({
      assigneeEmail: "  Admin@Krommino.CR  ",
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.assigneeEmail).toBe("admin@krommino.cr")
    }
  })

  it("rejects empty updateRequest or updateRequestCategory payloads", () => {
    expect(updateRequestSchema.safeParse({}).success).toBe(false)
    expect(updateRequestCategorySchema.safeParse({}).success).toBe(false)
  })

  it("enforces request category group enum and comment length bounds", () => {
    expect(
      createRequestCategorySchema.safeParse({
        name: "Mantenimiento",
        group: "administration",
      }).success
    ).toBe(true)
    expect(
      createRequestCategorySchema.safeParse({
        name: "Mantenimiento",
        group: "invalid-group",
      }).success
    ).toBe(false)
    expect(
      createRequestCommentSchema.safeParse({ message: "   " }).success
    ).toBe(false)
  })
})
