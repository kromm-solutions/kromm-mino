import { eq, inArray } from "drizzle-orm"
import { randomUUID } from "node:crypto"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { closeDatabase, getDatabase } from "@server/db"
import { condominiums, plans, user } from "@server/db/schema"
import {
  createFolder,
  deleteFilePermanently,
  downloadFile,
  getFolderTree,
  listCondominiumFiles,
  saveFileVersion,
  updateFileMetadata,
  uploadFile,
} from "@server/modules/archivos/service"
import { LocalDiskStorageDriver } from "@server/modules/archivos/storage"
import {
  createCondominiumForUser,
  listCondominiumsForUser,
} from "@server/modules/condominiums/service"
import { getCondominiumSeatSummary } from "@server/modules/plans/service"
import { listRequestCategories } from "@server/modules/requests/categories.service"
import {
  createRequest,
  listRequests,
  updateRequest,
} from "@server/modules/requests/service"
import { getReadinessStatus } from "@server/modules/system/get-health"
import { createUnit, listUnits } from "@server/modules/units/service"

describe("PostgreSQL domain integration", () => {
  const ownerId = `test-owner-${randomUUID()}`
  const outsiderId = `test-outsider-${randomUUID()}`
  const createdCondominiumIds: string[] = []

  beforeAll(async () => {
    const db = getDatabase()
    const now = new Date()
    await db.insert(user).values([
      {
        id: ownerId,
        name: "Integration Owner",
        email: `${ownerId}@integration.local`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: outsiderId,
        name: "Integration Outsider",
        email: `${outsiderId}@integration.local`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
    ])
  })

  afterAll(async () => {
    const db = getDatabase()
    if (createdCondominiumIds.length > 0) {
      await db
        .delete(condominiums)
        .where(inArray(condominiums.id, createdCondominiumIds))
    }
    await db.delete(user).where(inArray(user.id, [ownerId, outsiderId]))
    await closeDatabase()
  })

  it("reports healthy PostgreSQL readiness and seeded default plans", async () => {
    const readiness = await getReadinessStatus()
    expect(readiness.statusCode).toBe(200)
    expect(readiness.payload).toEqual({
      status: "ok",
      service: "krommino-api",
      database: "ok",
    })

    const defaultPlan = await getDatabase()
      .select()
      .from(plans)
      .where(eq(plans.code, "starter"))
      .limit(1)
      .then((rows) => rows.at(0))

    expect(defaultPlan).toBeDefined()
    expect(defaultPlan?.isDefault).toBe(true)
    expect(defaultPlan?.maxSeats).toBe(5)
    expect(defaultPlan?.maxStorageBytes).toBe(1_073_741_824)
  })

  it("enforces tenant isolation, duplicate units, seat counts, and request transitions", async () => {
    const created = await createCondominiumForUser(ownerId, {
      name: `Condominio Test ${randomUUID().slice(0, 8)}`,
    })
    createdCondominiumIds.push(created.id)
    expect(created.role).toBe("owner")

    const ownerCondos = await listCondominiumsForUser(ownerId)
    expect(ownerCondos.some((entry) => entry.id === created.id)).toBe(true)

    const outsiderCondos = await listCondominiumsForUser(outsiderId)
    expect(outsiderCondos.some((entry) => entry.id === created.id)).toBe(false)

    const outsiderUnits = await listUnits(created.id, outsiderId)
    expect(outsiderUnits).toEqual({ kind: "not-found" })

    const seats = await getCondominiumSeatSummary(getDatabase(), created.id)
    expect(seats).not.toBeNull()
    expect(seats?.activeMembers).toBe(1)
    expect(seats?.usedSeats).toBe(1)
    expect(seats?.availableSeats).toBe(4)

    const unitResult = await createUnit(created.id, ownerId, {
      building: "Torre Alpha",
      number: "101",
      area: "90.00",
      coefficient: "5.5",
      floor: 1,
    })
    expect(unitResult.kind).toBe("ok")
    if (unitResult.kind !== "ok") return

    const duplicateResult = await createUnit(created.id, ownerId, {
      building: "Torre Alpha",
      number: "101",
      code: "Torre Alpha-101",
    })
    expect(duplicateResult).toEqual({ kind: "duplicate" })

    const categories = await listRequestCategories(created.id, ownerId)
    expect(categories?.length).toBe(5)
    const categoryId = categories?.[0]?.id
    expect(categoryId).toBeDefined()
    if (!categoryId) return

    const requestCreated = await createRequest(created.id, ownerId, {
      title: "Revisión de portón eléctrico",
      description: "El sensor de apertura tarda en responder en horas pico.",
      categoryId,
      unitId: unitResult.unit.id,
    })
    expect(requestCreated?.kind).toBe("ok")
    if (requestCreated?.kind !== "ok") return

    const invalidJump = await updateRequest(
      created.id,
      requestCreated.request.id,
      ownerId,
      { status: "resolved" }
    )
    expect(invalidJump.kind).toBe("invalid-transition")

    const inProgress = await updateRequest(
      created.id,
      requestCreated.request.id,
      ownerId,
      { status: "in_progress", note: "Técnico asignado" }
    )
    expect(inProgress.kind).toBe("ok")

    const resolved = await updateRequest(
      created.id,
      requestCreated.request.id,
      ownerId,
      { status: "resolved", note: "Ajuste completado" }
    )
    expect(resolved.kind).toBe("ok")

    const storedRequests = await listRequests(created.id, ownerId)
    expect(storedRequests?.at(0)?.status).toBe("resolved")
  })

  it("manages condominium folders, files, versions, trash, and quota enforcement", async () => {
    const created = await createCondominiumForUser(ownerId, {
      name: `Condominio Archivos ${randomUUID().slice(0, 8)}`,
    })
    createdCondominiumIds.push(created.id)

    const storageDir = mkdtempSync(join(tmpdir(), "krommino-archivos-int-"))
    const driver = new LocalDiskStorageDriver(storageDir)

    try {
      const outsiderList = await listCondominiumFiles(created.id, outsiderId, {
        view: "folder",
        parentId: null,
      })
      expect(outsiderList).toEqual({ kind: "not-found" })

      const folderRes = await createFolder(created.id, ownerId, {
        kind: "folder",
        name: "Actas",
        parentId: null,
      })
      expect(folderRes.kind).toBe("ok")
      if (folderRes.kind !== "ok") return

      const treeRes = await getFolderTree(created.id, ownerId)
      expect(treeRes.kind).toBe("ok")
      if (treeRes.kind === "ok") {
        expect(treeRes.folders.some((f) => f.id === folderRes.item.id)).toBe(
          true
        )
      }

      const initialBytes = new TextEncoder().encode("# Acta 1\nContenido base.")
      const uploadRes = await uploadFile(
        created.id,
        ownerId,
        {
          name: "acta-01.md",
          mimeType: "text/markdown",
          parentId: folderRes.item.id,
          bytes: initialBytes,
        },
        driver
      )
      expect(uploadRes.kind).toBe("ok")
      if (uploadRes.kind !== "ok") return

      const favRes = await updateFileMetadata(
        created.id,
        ownerId,
        uploadRes.item.id,
        { action: "favorite", isFavorite: true }
      )
      expect(favRes.kind).toBe("ok")
      if (favRes.kind === "ok") expect(favRes.item.isFavorite).toBe(true)

      const updatedBytes = new TextEncoder().encode(
        "# Acta 1\nVersión actualizada."
      )
      const versionRes = await saveFileVersion(
        created.id,
        ownerId,
        uploadRes.item.id,
        { bytes: updatedBytes, mimeType: "text/markdown" },
        driver
      )
      expect(versionRes.kind).toBe("ok")

      const downloaded = await downloadFile(
        created.id,
        ownerId,
        uploadRes.item.id,
        driver
      )
      expect(downloaded.kind).toBe("ok")
      if (downloaded.kind === "ok") {
        expect(new TextDecoder().decode(downloaded.bytes)).toContain(
          "Versión actualizada."
        )
      }

      // Enforce manual storage override below next upload size
      await getDatabase()
        .update(condominiums)
        .set({ storageLimitOverrideBytes: updatedBytes.byteLength + 2 })
        .where(eq(condominiums.id, created.id))

      const overQuota = await uploadFile(
        created.id,
        ownerId,
        {
          name: "excede.txt",
          parentId: null,
          bytes: new TextEncoder().encode("12345"),
        },
        driver
      )
      expect(overQuota.kind).toBe("quota-exceeded")

      const trashed = await updateFileMetadata(
        created.id,
        ownerId,
        uploadRes.item.id,
        { action: "trash", trashed: true }
      )
      expect(trashed.kind).toBe("ok")

      const purged = await deleteFilePermanently(
        created.id,
        ownerId,
        folderRes.item.id,
        driver
      )
      expect(purged).toEqual({ kind: "ok" })
    } finally {
      rmSync(storageDir, { recursive: true, force: true })
    }
  })
})
