import { describe, expect, it } from "vitest"
import {
  checklistDraftSchema,
  createChecklistSchema,
  markChecklistTaskSchema,
} from "../validation"

describe("checklists validation schemas", () => {
  it("accepts strict checklist creation and rejects unknown fields", () => {
    expect(
      createChecklistSchema.safeParse({
        name: "  Ronda nocturna  ",
        tasks: [{ title: "Revisar portón principal" }],
      }).success
    ).toBe(true)

    expect(
      checklistDraftSchema.safeParse({
        name: "Ronda",
        tasks: [],
        unexpectedField: true,
      }).success
    ).toBe(false)
  })

  it("validates discriminated task completion vs incident reporting", () => {
    expect(
      markChecklistTaskSchema.safeParse({ result: "complete" }).success
    ).toBe(true)
    expect(
      markChecklistTaskSchema.safeParse({
        result: "incident",
        incidentReason: "Luminaria apagada en acceso B",
      }).success
    ).toBe(true)
    expect(
      markChecklistTaskSchema.safeParse({
        result: "incident",
        incidentReason: "   ",
      }).success
    ).toBe(false)
  })
})
