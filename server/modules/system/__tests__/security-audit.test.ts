import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function collectTsFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(fullPath))
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(fullPath)
    }
  }
  return results
}

describe("API security & architectural boundaries", () => {
  const apiRoot = path.resolve(process.cwd(), "src/routes/api")
  const apiFiles = collectTsFiles(apiRoot)

  it("enforces session authentication on every private API route", () => {
    const publicAllowlist = new Set([
      path.join("auth", "$.ts"),
      "health.ts",
      path.join("invitations", "lookup.ts"),
    ])

    for (const file of apiFiles) {
      const relative = path.relative(apiRoot, file)
      if (publicAllowlist.has(relative)) continue
      const content = readFileSync(file, "utf8")
      expect(
        content.includes("getSession("),
        `${relative} must call getSession(request)`
      ).toBe(true)
    }
  })

  it("validates UUID params on all condominium-scoped routes", () => {
    for (const file of apiFiles) {
      if (!file.includes("$condominiumId")) continue
      const content = readFileSync(file, "utf8")
      expect(
        content.includes("z.uuid()"),
        `${file} must validate UUID parameters`
      ).toBe(true)
    }
  })

  it("guards all privileged platform mutation/overview endpoints with isPlatformAdmin", () => {
    const platformRoot = path.join(apiRoot, "platform")
    const platformFiles = collectTsFiles(platformRoot)
    for (const file of platformFiles) {
      const content = readFileSync(file, "utf8")
      expect(
        content.includes("isPlatformAdmin("),
        `${path.relative(apiRoot, file)} must check isPlatformAdmin`
      ).toBe(true)
    }
  })

  it("keeps server/ decoupled from frontend and router frameworks (ADR-0001)", () => {
    const serverRoot = path.resolve(process.cwd(), "server")
    const serverFiles = collectTsFiles(serverRoot)
    for (const file of serverFiles) {
      if (file.includes("__tests__")) continue
      const content = readFileSync(file, "utf8")
      expect(content).not.toMatch(/@tanstack\/react-/)
      expect(content).not.toMatch(/from ["']@\/components\//)
    }
  })
})
