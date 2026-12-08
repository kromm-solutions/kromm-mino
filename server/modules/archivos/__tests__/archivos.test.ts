import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  LocalDiskStorageDriver,
  buildCondominiumStorageKey,
  resolveSafeStoragePath,
} from "../storage"
import {
  createFolderSchema,
  extractFileExtension,
  fileNameSchema,
  normalizeMimeType,
  patchFileSchema,
  resolveStorageQuota,
  sanitizeDownloadFilename,
} from "../validation"

describe("archivos validation and local storage driver", () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("extracts extensions, sanitizes names, and rejects path traversal names", () => {
    expect(extractFileExtension("Presupuesto_2026.XLSX")).toBe("xlsx")
    expect(extractFileExtension(".hidden")).toBe("")
    expect(extractFileExtension("README")).toBe("")
    expect(normalizeMimeType(null, "md")).toBe("text/markdown")
    expect(normalizeMimeType("text/plain; charset=utf-8", "txt")).toBe(
      "text/plain"
    )
    expect(sanitizeDownloadFilename('acta "2026"/v1.docx')).toBe(
      "acta _2026__v1.docx"
    )

    expect(fileNameSchema.safeParse("Actas 2026").success).toBe(true)
    expect(fileNameSchema.safeParse("../secret.txt").success).toBe(false)
    expect(fileNameSchema.safeParse("a/b.txt").success).toBe(false)
    expect(
      createFolderSchema.safeParse({ name: "Reglamentos", parentId: null })
        .success
    ).toBe(true)
    expect(
      patchFileSchema.safeParse({ action: "favorite", isFavorite: true })
        .success
    ).toBe(true)
  })

  it("resolves condominium storage quota prioritizing override, then plan, then fallback", () => {
    expect(
      resolveStorageQuota({
        storageLimitOverrideBytes: 2_000_000_000,
        planMaxStorageBytes: 1_000_000_000,
        hasAssignedPlan: true,
        fallbackMaxStorageBytes: 500_000_000,
        hasFallbackPlan: true,
        defaultFallbackStorageBytes: 1_073_741_824,
      })
    ).toBe(2_000_000_000)

    expect(
      resolveStorageQuota({
        storageLimitOverrideBytes: null,
        planMaxStorageBytes: null,
        hasAssignedPlan: true,
        fallbackMaxStorageBytes: 500_000_000,
        hasFallbackPlan: true,
        defaultFallbackStorageBytes: 1_073_741_824,
      })
    ).toBeNull()

    expect(
      resolveStorageQuota({
        storageLimitOverrideBytes: null,
        planMaxStorageBytes: null,
        hasAssignedPlan: false,
        fallbackMaxStorageBytes: null,
        hasFallbackPlan: false,
        defaultFallbackStorageBytes: 1_073_741_824,
      })
    ).toBe(1_073_741_824)
  })

  it("reads, writes, deletes, and prevents path traversal in LocalDiskStorageDriver", async () => {
    const rootDir = mkdtempSync(join(tmpdir(), "krommino-archivos-"))
    tempDirs.push(rootDir)
    const driver = new LocalDiskStorageDriver(rootDir)
    const key = buildCondominiumStorageKey(
      "00000000-0000-0000-0000-000000000001",
      "00000000-0000-0000-0000-000000000002",
      "md"
    )
    const payload = new TextEncoder().encode("# Acta de Asamblea\n\nAprobada.")

    await driver.put(key, payload)
    const loaded = await driver.get(key)
    expect(loaded).not.toBeNull()
    expect(new TextDecoder().decode(loaded!)).toBe(
      "# Acta de Asamblea\n\nAprobada."
    )

    await driver.delete(key)
    expect(await driver.get(key)).toBeNull()
    await expect(driver.delete(key)).resolves.toBeUndefined()

    expect(() => resolveSafeStoragePath(rootDir, "../escape.txt")).toThrow()
    expect(() =>
      resolveSafeStoragePath(rootDir, "condominiums/../../escape.txt")
    ).toThrow()
  })
})
