import { describe, expect, it } from "vitest"
import {
  createFilterQuery,
  createFilterRule,
} from "@/components/reui/filters/filters"
import { matchesFilterQuery } from "../reui-filters-es"

type SampleMember = {
  name: string
  role: string
  email: string
}

const accessors = {
  name: (m: SampleMember) => m.name,
  role: (m: SampleMember) => m.role,
  email: (m: SampleMember) => m.email,
}

describe("matchesFilterQuery", () => {
  const sample: SampleMember = {
    name: "Ana Morales",
    role: "manager",
    email: "ana@krommino.local",
  }

  it("evaluates AND / OR rules, negation, and string operators", () => {
    const andQuery = createFilterQuery([
      createFilterRule({
        id: "r1",
        path: ["role"],
        operator: "is",
        value: "manager",
      }),
      createFilterRule({
        id: "r2",
        path: ["name"],
        operator: "contains",
        value: "morales",
      }),
    ])
    expect(matchesFilterQuery(sample, andQuery, accessors)).toBe(true)

    const negatedQuery = createFilterQuery([
      createFilterRule({
        id: "r3",
        path: ["role"],
        operator: "is",
        value: "manager",
        negated: true,
      }),
    ])
    expect(matchesFilterQuery(sample, negatedQuery, accessors)).toBe(false)

    const anyQuery = createFilterQuery(
      [
        createFilterRule({
          id: "r4",
          path: ["role"],
          operator: "is",
          value: "owner",
        }),
        createFilterRule({
          id: "r5",
          path: ["email"],
          operator: "ends_with",
          value: ".local",
        }),
      ],
      "or"
    )
    expect(matchesFilterQuery(sample, anyQuery, accessors)).toBe(true)
  })
})
