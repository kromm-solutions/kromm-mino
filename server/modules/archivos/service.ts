import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  sql,
} from "drizzle-orm"
import { randomUUID } from "node:crypto"
import { getDatabase, type Database } from "@server/db"
import {
  condominiumFiles,
  condominiumMemberships,
  condominiums,
  plans,
  user,
} from "@server/db/schema"
import {
  canManageCondominium,
  getCondominiumMembership,
} from "@server/modules/condominiums/access"
import {
  DEFAULT_FALLBACK_STORAGE_BYTES,
  getDefaultPlan,
} from "@server/modules/plans/service"
import {
  buildCondominiumStorageKey,
  getStorageDriver,
  type StorageDriver,
} from "./storage"
import {
  extractFileExtension,
  normalizeMimeType,
  resolveStorageQuota,
  type CreateFolderInput,
  type ListFilesView,
  type PatchFileInput,
} from "./validation"

type QueryExecutor = Pick<Database, "select" | "insert" | "update" | "delete">

export type ArchivoBreadcrumb = {
  id: string
  name: string
}

export type CondominiumStorageSummary = {
  planName: string
  storageLimitOverrideBytes: number | null
  storageLimitBytes: number | null
  usedBytes: number
  availableBytes: number | null
  isAtLimit: boolean
}

export type ArchivoItem = {
  id: string
  condominiumId: string
  parentId: string | null
  kind: "folder" | "file"
  name: string
  extension: string
  mimeType: string
  sizeBytes: number
  childCount: number
  isFavorite: boolean
  trashedAt: string | null
  ownerMembershipId: string | null
  ownerName: string
  ownerEmail: string | null
  updatedByName: string
  createdAt: string
  updatedAt: string
}

export type ArchivoFolderNode = {
  id: string
  name: string
  parentId: string | null
  isFavorite: boolean
  childCount: number
  updatedAt: string
}

async function resolveStorageSummary(
  executor: QueryExecutor,
  condominiumId: string
): Promise<CondominiumStorageSummary | null> {
  const condo = await executor
    .select({
      id: condominiums.id,
      storageLimitOverrideBytes: condominiums.storageLimitOverrideBytes,
      resolvedPlanId: plans.id,
      planName: plans.name,
      planMaxStorageBytes: plans.maxStorageBytes,
    })
    .from(condominiums)
    .leftJoin(plans, eq(condominiums.planId, plans.id))
    .where(eq(condominiums.id, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))

  if (!condo) return null

  const fallbackPlan = condo.resolvedPlanId
    ? null
    : await getDefaultPlan(executor).then(async (planRow) => {
        if (!planRow) return null
        return executor
          .select({
            id: plans.id,
            name: plans.name,
            maxStorageBytes: plans.maxStorageBytes,
          })
          .from(plans)
          .where(eq(plans.id, planRow.id))
          .limit(1)
          .then((rows) => rows.at(0) ?? null)
      })

  const [usageRow] = await executor
    .select({
      totalBytes: sql<string>`COALESCE(SUM(${condominiumFiles.sizeBytes}), 0)`,
    })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        eq(condominiumFiles.kind, "file")
      )
    )

  const usedBytes = Number(usageRow.totalBytes)
  const storageLimitBytes = resolveStorageQuota({
    storageLimitOverrideBytes: condo.storageLimitOverrideBytes,
    planMaxStorageBytes: condo.planMaxStorageBytes,
    hasAssignedPlan: Boolean(condo.resolvedPlanId),
    fallbackMaxStorageBytes: fallbackPlan?.maxStorageBytes ?? null,
    hasFallbackPlan: Boolean(fallbackPlan),
    defaultFallbackStorageBytes: DEFAULT_FALLBACK_STORAGE_BYTES,
  })
  const availableBytes =
    storageLimitBytes === null
      ? null
      : Math.max(0, storageLimitBytes - usedBytes)

  return {
    planName: condo.planName ?? fallbackPlan?.name ?? "Sin plan",
    storageLimitOverrideBytes: condo.storageLimitOverrideBytes,
    storageLimitBytes,
    usedBytes,
    availableBytes,
    isAtLimit: storageLimitBytes !== null && usedBytes >= storageLimitBytes,
  }
}

export async function getCondominiumStorageSummary(
  condominiumId: string,
  userId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const summary = await resolveStorageSummary(getDatabase(), condominiumId)
  if (!summary) return { kind: "not-found" as const }
  return { kind: "ok" as const, storage: summary }
}

async function buildBreadcrumbs(
  executor: QueryExecutor,
  condominiumId: string,
  folderId: string | null
): Promise<ArchivoBreadcrumb[] | null> {
  if (!folderId) return []

  const allFolders = await executor
    .select({
      id: condominiumFiles.id,
      name: condominiumFiles.name,
      parentId: condominiumFiles.parentId,
      trashedAt: condominiumFiles.trashedAt,
    })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        eq(condominiumFiles.kind, "folder")
      )
    )

  const byId = new Map(allFolders.map((folder) => [folder.id, folder]))
  const current = byId.get(folderId)
  if (!current || current.trashedAt !== null) return null

  const trail: ArchivoBreadcrumb[] = []
  const visited = new Set<string>()
  let cursor: typeof current | undefined = current
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id)
    trail.unshift({ id: cursor.id, name: cursor.name })
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined
  }
  return trail
}

async function hydrateItems(
  executor: QueryExecutor,
  condominiumId: string,
  rows: Array<typeof condominiumFiles.$inferSelect>
): Promise<ArchivoItem[]> {
  if (rows.length === 0) return []

  const [allActiveItems, userRows, ownerRows] = await Promise.all([
    executor
      .select({
        id: condominiumFiles.id,
        parentId: condominiumFiles.parentId,
        kind: condominiumFiles.kind,
        sizeBytes: condominiumFiles.sizeBytes,
      })
      .from(condominiumFiles)
      .where(
        and(
          eq(condominiumFiles.condominiumId, condominiumId),
          isNull(condominiumFiles.trashedAt)
        )
      ),
    executor
      .select({ id: user.id, name: user.name, email: user.email })
      .from(user)
      .where(
        inArray(
          user.id,
          Array.from(
            new Set(
              rows.flatMap((row) => [row.createdByUserId, row.updatedByUserId])
            )
          )
        )
      ),
    (() => {
      const membershipIds = Array.from(
        new Set(
          rows
            .map((row) => row.ownerMembershipId)
            .filter((value): value is string => Boolean(value))
        )
      )
      if (membershipIds.length === 0) return Promise.resolve([])
      return executor
        .select({
          membershipId: condominiumMemberships.id,
          name: user.name,
          email: user.email,
        })
        .from(condominiumMemberships)
        .innerJoin(user, eq(condominiumMemberships.userId, user.id))
        .where(inArray(condominiumMemberships.id, membershipIds))
    })(),
  ])

  const childrenMap = new Map<string, typeof allActiveItems>()
  for (const item of allActiveItems) {
    if (!item.parentId) continue
    const list = childrenMap.get(item.parentId) ?? []
    list.push(item)
    childrenMap.set(item.parentId, list)
  }

  const usersById = new Map(userRows.map((entry) => [entry.id, entry]))
  const ownersByMembershipId = new Map(
    ownerRows.map((entry) => [entry.membershipId, entry])
  )

  const folderMetricsCache = new Map<
    string,
    { childCount: number; sizeBytes: number }
  >()

  function computeFolderMetrics(
    folderId: string,
    seen = new Set<string>()
  ): { childCount: number; sizeBytes: number } {
    const cached = folderMetricsCache.get(folderId)
    if (cached) return cached
    if (seen.has(folderId)) return { childCount: 0, sizeBytes: 0 }
    seen.add(folderId)

    const directChildren = childrenMap.get(folderId) ?? []
    let sizeBytes = 0
    for (const child of directChildren) {
      if (child.kind === "file") {
        sizeBytes += Number(child.sizeBytes)
      } else {
        sizeBytes += computeFolderMetrics(child.id, seen).sizeBytes
      }
    }
    const result = { childCount: directChildren.length, sizeBytes }
    folderMetricsCache.set(folderId, result)
    return result
  }

  return rows.map((row) => {
    const owner = row.ownerMembershipId
      ? ownersByMembershipId.get(row.ownerMembershipId)
      : undefined
    const creator = usersById.get(row.createdByUserId)
    const updater = usersById.get(row.updatedByUserId)
    const folderMetrics =
      row.kind === "folder" ? computeFolderMetrics(row.id) : null

    return {
      id: row.id,
      condominiumId: row.condominiumId,
      parentId: row.parentId,
      kind: row.kind,
      name: row.name,
      extension: row.extension,
      mimeType: row.mimeType,
      sizeBytes: folderMetrics
        ? folderMetrics.sizeBytes
        : Number(row.sizeBytes),
      childCount: folderMetrics ? folderMetrics.childCount : 0,
      isFavorite: row.isFavorite,
      trashedAt: row.trashedAt ? row.trashedAt.toISOString() : null,
      ownerMembershipId: row.ownerMembershipId,
      ownerName: owner?.name ?? creator?.name ?? "Miembro",
      ownerEmail: owner?.email ?? creator?.email ?? null,
      updatedByName: updater?.name ?? creator?.name ?? "Miembro",
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  })
}

export async function listCondominiumFiles(
  condominiumId: string,
  userId: string,
  options: { view: ListFilesView; parentId?: string | null }
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const db = getDatabase()
  const storage = await resolveStorageSummary(db, condominiumId)
  if (!storage) return { kind: "not-found" as const }

  if (options.view === "shared") {
    return {
      kind: "ok" as const,
      items: [] as ArchivoItem[],
      breadcrumbs: [] as ArchivoBreadcrumb[],
      storage,
      canManage: canManageCondominium(membership.role),
    }
  }

  let breadcrumbs: ArchivoBreadcrumb[] = []
  if (options.view === "folder" && options.parentId) {
    const resolvedTrail = await buildBreadcrumbs(
      db,
      condominiumId,
      options.parentId
    )
    if (!resolvedTrail) return { kind: "folder-not-found" as const }
    breadcrumbs = resolvedTrail
  }

  const rows = await db
    .select()
    .from(condominiumFiles)
    .where(
      options.view === "folder"
        ? and(
            eq(condominiumFiles.condominiumId, condominiumId),
            isNull(condominiumFiles.trashedAt),
            options.parentId
              ? eq(condominiumFiles.parentId, options.parentId)
              : isNull(condominiumFiles.parentId)
          )
        : options.view === "recent"
          ? and(
              eq(condominiumFiles.condominiumId, condominiumId),
              isNull(condominiumFiles.trashedAt),
              eq(condominiumFiles.kind, "file")
            )
          : options.view === "favorites"
            ? and(
                eq(condominiumFiles.condominiumId, condominiumId),
                isNull(condominiumFiles.trashedAt),
                eq(condominiumFiles.isFavorite, true)
              )
            : and(
                eq(condominiumFiles.condominiumId, condominiumId),
                isNotNull(condominiumFiles.trashedAt)
              )
    )
    .orderBy(
      options.view === "recent"
        ? desc(condominiumFiles.updatedAt)
        : asc(condominiumFiles.kind),
      desc(condominiumFiles.updatedAt),
      asc(condominiumFiles.name)
    )

  const items = await hydrateItems(db, condominiumId, rows)

  return {
    kind: "ok" as const,
    items,
    breadcrumbs,
    storage,
    canManage: canManageCondominium(membership.role),
  }
}

export async function getFolderTree(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const db = getDatabase()
  const allActive = await db
    .select({
      id: condominiumFiles.id,
      name: condominiumFiles.name,
      parentId: condominiumFiles.parentId,
      kind: condominiumFiles.kind,
      isFavorite: condominiumFiles.isFavorite,
      updatedAt: condominiumFiles.updatedAt,
    })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        isNull(condominiumFiles.trashedAt)
      )
    )
    .orderBy(asc(condominiumFiles.name))

  const childCounts = new Map<string, number>()
  for (const item of allActive) {
    if (!item.parentId) continue
    childCounts.set(item.parentId, (childCounts.get(item.parentId) ?? 0) + 1)
  }

  const folders: ArchivoFolderNode[] = allActive
    .filter((item) => item.kind === "folder")
    .map((folder) => ({
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      isFavorite: folder.isFavorite,
      childCount: childCounts.get(folder.id) ?? 0,
      updatedAt: folder.updatedAt.toISOString(),
    }))

  return { kind: "ok" as const, folders }
}

export async function getFileDetail(
  condominiumId: string,
  userId: string,
  fileId: string
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const db = getDatabase()
  const row = await db
    .select()
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))

  if (!row) return { kind: "file-not-found" as const }

  const [items, breadcrumbs] = await Promise.all([
    hydrateItems(db, condominiumId, [row]),
    row.parentId
      ? buildBreadcrumbs(db, condominiumId, row.parentId)
      : Promise.resolve([]),
  ])

  const file = items.at(0)
  if (!file) return { kind: "file-not-found" as const }

  return {
    kind: "ok" as const,
    file,
    breadcrumbs: breadcrumbs ?? [],
    canManage: canManageCondominium(membership.role),
  }
}

export async function createFolder(
  condominiumId: string,
  userId: string,
  input: CreateFolderInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const parentId = input.parentId ?? null
  if (parentId) {
    const parent = await db
      .select({ id: condominiumFiles.id })
      .from(condominiumFiles)
      .where(
        and(
          eq(condominiumFiles.id, parentId),
          eq(condominiumFiles.condominiumId, condominiumId),
          eq(condominiumFiles.kind, "folder"),
          isNull(condominiumFiles.trashedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!parent) return { kind: "folder-not-found" as const }
  }

  const duplicate = await db
    .select({ id: condominiumFiles.id })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        isNull(condominiumFiles.trashedAt),
        parentId
          ? eq(condominiumFiles.parentId, parentId)
          : isNull(condominiumFiles.parentId),
        sql`LOWER(${condominiumFiles.name}) = LOWER(${input.name})`
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (duplicate) return { kind: "duplicate-name" as const }

  const [created] = await db
    .insert(condominiumFiles)
    .values({
      condominiumId,
      parentId,
      kind: "folder",
      name: input.name,
      extension: "",
      mimeType: "inode/directory",
      sizeBytes: 0,
      storageKey: null,
      ownerMembershipId: membership.id,
      createdByUserId: userId,
      updatedByUserId: userId,
    })
    .returning()

  const [item] = await hydrateItems(db, condominiumId, [created])
  return { kind: "ok" as const, item }
}

export async function uploadFile(
  condominiumId: string,
  userId: string,
  input: {
    name: string
    mimeType?: string | null
    parentId?: string | null
    bytes: Uint8Array
  },
  driver: StorageDriver = getStorageDriver()
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const parentId = input.parentId ?? null
  if (parentId) {
    const parent = await db
      .select({ id: condominiumFiles.id })
      .from(condominiumFiles)
      .where(
        and(
          eq(condominiumFiles.id, parentId),
          eq(condominiumFiles.condominiumId, condominiumId),
          eq(condominiumFiles.kind, "folder"),
          isNull(condominiumFiles.trashedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!parent) return { kind: "folder-not-found" as const }
  }

  const duplicate = await db
    .select({ id: condominiumFiles.id })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        isNull(condominiumFiles.trashedAt),
        parentId
          ? eq(condominiumFiles.parentId, parentId)
          : isNull(condominiumFiles.parentId),
        sql`LOWER(${condominiumFiles.name}) = LOWER(${input.name})`
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (duplicate) return { kind: "duplicate-name" as const }

  const extension = extractFileExtension(input.name)
  const mimeType = normalizeMimeType(input.mimeType, extension)
  const fileId = randomUUID()
  const storageKey = buildCondominiumStorageKey(
    condominiumId,
    fileId,
    extension
  )

  const preCheck = await resolveStorageSummary(db, condominiumId)
  if (!preCheck) return { kind: "not-found" as const }
  if (
    preCheck.storageLimitBytes !== null &&
    preCheck.usedBytes + input.bytes.byteLength > preCheck.storageLimitBytes
  ) {
    return { kind: "quota-exceeded" as const, storage: preCheck }
  }

  await driver.put(storageKey, input.bytes)

  try {
    const txResult = await db.transaction(async (transaction) => {
      await transaction.execute(
        sql`SELECT ${condominiums.id} FROM ${condominiums} WHERE ${condominiums.id} = ${condominiumId} FOR UPDATE`
      )
      const summary = await resolveStorageSummary(transaction, condominiumId)
      if (!summary) return { kind: "not-found" as const }
      if (
        summary.storageLimitBytes !== null &&
        summary.usedBytes + input.bytes.byteLength > summary.storageLimitBytes
      ) {
        return { kind: "quota-exceeded" as const, storage: summary }
      }

      const [created] = await transaction
        .insert(condominiumFiles)
        .values({
          id: fileId,
          condominiumId,
          parentId,
          kind: "file",
          name: input.name,
          extension,
          mimeType,
          sizeBytes: input.bytes.byteLength,
          storageKey,
          ownerMembershipId: membership.id,
          createdByUserId: userId,
          updatedByUserId: userId,
        })
        .returning()

      return { kind: "ok" as const, created }
    })

    if (txResult.kind !== "ok") {
      await driver.delete(storageKey)
      return txResult
    }

    const [item] = await hydrateItems(db, condominiumId, [txResult.created])
    return { kind: "ok" as const, item }
  } catch (error) {
    await driver.delete(storageKey)
    throw error
  }
}

export async function downloadFile(
  condominiumId: string,
  userId: string,
  fileId: string,
  driver: StorageDriver = getStorageDriver()
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }

  const db = getDatabase()
  const row = await db
    .select()
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId),
        eq(condominiumFiles.kind, "file")
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))

  if (!row || !row.storageKey) return { kind: "file-not-found" as const }

  const bytes = await driver.get(row.storageKey)
  if (!bytes) return { kind: "blob-missing" as const }

  return {
    kind: "ok" as const,
    name: row.name,
    mimeType: row.mimeType,
    sizeBytes: bytes.byteLength,
    bytes,
  }
}

async function collectDescendantFolderIds(
  executor: QueryExecutor,
  condominiumId: string,
  rootFolderId: string
): Promise<string[]> {
  const rows = await executor
    .select({ id: condominiumFiles.id, parentId: condominiumFiles.parentId })
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.condominiumId, condominiumId),
        eq(condominiumFiles.kind, "folder")
      )
    )
  const childrenByParent = new Map<string, string[]>()
  for (const row of rows) {
    if (!row.parentId) continue
    const list = childrenByParent.get(row.parentId) ?? []
    list.push(row.id)
    childrenByParent.set(row.parentId, list)
  }

  const collected: string[] = []
  const queue = [rootFolderId]
  const seen = new Set<string>()
  while (queue.length > 0) {
    const current = queue.shift()!
    if (seen.has(current)) continue
    seen.add(current)
    collected.push(current)
    for (const childId of childrenByParent.get(current) ?? []) {
      queue.push(childId)
    }
  }
  return collected
}

export async function updateFileMetadata(
  condominiumId: string,
  userId: string,
  fileId: string,
  patch: PatchFileInput
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const existing = await db
    .select()
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))

  if (!existing) return { kind: "file-not-found" as const }

  if (patch.action === "rename") {
    if (existing.trashedAt === null) {
      const duplicate = await db
        .select({ id: condominiumFiles.id })
        .from(condominiumFiles)
        .where(
          and(
            eq(condominiumFiles.condominiumId, condominiumId),
            isNull(condominiumFiles.trashedAt),
            ne(condominiumFiles.id, fileId),
            existing.parentId
              ? eq(condominiumFiles.parentId, existing.parentId)
              : isNull(condominiumFiles.parentId),
            sql`LOWER(${condominiumFiles.name}) = LOWER(${patch.name})`
          )
        )
        .limit(1)
        .then((rows) => rows.at(0))
      if (duplicate) return { kind: "duplicate-name" as const }
    }

    const nextExtension =
      existing.kind === "file" ? extractFileExtension(patch.name) : ""
    const nextMimeType =
      existing.kind === "file"
        ? normalizeMimeType(null, nextExtension)
        : existing.mimeType

    const [updated] = await db
      .update(condominiumFiles)
      .set({
        name: patch.name,
        extension: nextExtension,
        mimeType: nextMimeType,
        updatedByUserId: userId,
        updatedAt: new Date(),
      })
      .where(eq(condominiumFiles.id, fileId))
      .returning()

    const [item] = await hydrateItems(db, condominiumId, [updated])
    return { kind: "ok" as const, item }
  }

  if (patch.action === "favorite") {
    const [updated] = await db
      .update(condominiumFiles)
      .set({
        isFavorite: patch.isFavorite,
        updatedByUserId: userId,
        updatedAt: new Date(),
      })
      .where(eq(condominiumFiles.id, fileId))
      .returning()

    const [item] = await hydrateItems(db, condominiumId, [updated])
    return { kind: "ok" as const, item }
  }

  // patch.action === "trash"
  const now = new Date()
  if (!patch.trashed) {
    // Restore: check active sibling name conflict and ensure parent is active (else restore to root).
    let targetParentId = existing.parentId
    if (targetParentId) {
      const parent = await db
        .select({ trashedAt: condominiumFiles.trashedAt })
        .from(condominiumFiles)
        .where(eq(condominiumFiles.id, targetParentId))
        .limit(1)
        .then((rows) => rows.at(0))
      if (!parent || parent.trashedAt !== null) {
        targetParentId = null
      }
    }

    const duplicate = await db
      .select({ id: condominiumFiles.id })
      .from(condominiumFiles)
      .where(
        and(
          eq(condominiumFiles.condominiumId, condominiumId),
          isNull(condominiumFiles.trashedAt),
          ne(condominiumFiles.id, fileId),
          targetParentId
            ? eq(condominiumFiles.parentId, targetParentId)
            : isNull(condominiumFiles.parentId),
          sql`LOWER(${condominiumFiles.name}) = LOWER(${existing.name})`
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (duplicate) return { kind: "duplicate-name" as const }

    const [updated] = await db.transaction(async (transaction) => {
      if (existing.kind === "folder") {
        const folderIds = await collectDescendantFolderIds(
          transaction,
          condominiumId,
          existing.id
        )
        await transaction
          .update(condominiumFiles)
          .set({ trashedAt: null, updatedByUserId: userId, updatedAt: now })
          .where(
            and(
              eq(condominiumFiles.condominiumId, condominiumId),
              inArray(condominiumFiles.parentId, folderIds)
            )
          )
        await transaction
          .update(condominiumFiles)
          .set({ trashedAt: null, updatedByUserId: userId, updatedAt: now })
          .where(
            and(
              eq(condominiumFiles.condominiumId, condominiumId),
              inArray(condominiumFiles.id, folderIds)
            )
          )
      }

      return transaction
        .update(condominiumFiles)
        .set({
          parentId: targetParentId,
          trashedAt: null,
          updatedByUserId: userId,
          updatedAt: now,
        })
        .where(eq(condominiumFiles.id, fileId))
        .returning()
    })

    const [item] = await hydrateItems(db, condominiumId, [updated])
    return { kind: "ok" as const, item }
  }

  const [updated] = await db.transaction(async (transaction) => {
    if (existing.kind === "folder") {
      const folderIds = await collectDescendantFolderIds(
        transaction,
        condominiumId,
        existing.id
      )
      await transaction
        .update(condominiumFiles)
        .set({
          trashedAt: now,
          updatedByUserId: userId,
          updatedAt: now,
        })
        .where(
          and(
            eq(condominiumFiles.condominiumId, condominiumId),
            isNull(condominiumFiles.trashedAt),
            inArray(condominiumFiles.parentId, folderIds)
          )
        )
      await transaction
        .update(condominiumFiles)
        .set({
          trashedAt: now,
          updatedByUserId: userId,
          updatedAt: now,
        })
        .where(
          and(
            eq(condominiumFiles.condominiumId, condominiumId),
            isNull(condominiumFiles.trashedAt),
            inArray(condominiumFiles.id, folderIds)
          )
        )
    }

    return transaction
      .update(condominiumFiles)
      .set({
        trashedAt: now,
        updatedByUserId: userId,
        updatedAt: now,
      })
      .where(eq(condominiumFiles.id, fileId))
      .returning()
  })

  const [item] = await hydrateItems(db, condominiumId, [updated])
  return { kind: "ok" as const, item }
}

export async function deleteFilePermanently(
  condominiumId: string,
  userId: string,
  fileId: string,
  driver: StorageDriver = getStorageDriver()
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const existing = await db
    .select()
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))

  if (!existing) return { kind: "file-not-found" as const }

  const keysToDelete: string[] = []
  if (existing.kind === "file") {
    if (existing.storageKey) keysToDelete.push(existing.storageKey)
  } else {
    const folderIds = await collectDescendantFolderIds(
      db,
      condominiumId,
      existing.id
    )
    const descendantFiles = await db
      .select({ storageKey: condominiumFiles.storageKey })
      .from(condominiumFiles)
      .where(
        and(
          eq(condominiumFiles.condominiumId, condominiumId),
          eq(condominiumFiles.kind, "file"),
          inArray(condominiumFiles.parentId, folderIds)
        )
      )
    for (const file of descendantFiles) {
      if (file.storageKey) keysToDelete.push(file.storageKey)
    }
  }

  await db
    .delete(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId)
      )
    )

  await Promise.allSettled(keysToDelete.map((key) => driver.delete(key)))
  return { kind: "ok" as const }
}

export async function saveFileVersion(
  condominiumId: string,
  userId: string,
  fileId: string,
  input: { bytes: Uint8Array; mimeType?: string | null },
  driver: StorageDriver = getStorageDriver()
) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManageCondominium(membership.role)) {
    return { kind: "forbidden" as const }
  }

  const db = getDatabase()
  const existing = await db
    .select()
    .from(condominiumFiles)
    .where(
      and(
        eq(condominiumFiles.id, fileId),
        eq(condominiumFiles.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))

  if (!existing) return { kind: "file-not-found" as const }
  if (existing.kind !== "file") return { kind: "not-a-file" as const }
  if (existing.trashedAt !== null) return { kind: "trashed" as const }

  const nextStorageKey = buildCondominiumStorageKey(
    condominiumId,
    `${existing.id}-${randomUUID()}`,
    existing.extension
  )
  const nextMimeType = normalizeMimeType(
    input.mimeType ?? existing.mimeType,
    existing.extension
  )

  await driver.put(nextStorageKey, input.bytes)

  try {
    const txResult = await db.transaction(async (transaction) => {
      await transaction.execute(
        sql`SELECT ${condominiums.id} FROM ${condominiums} WHERE ${condominiums.id} = ${condominiumId} FOR UPDATE`
      )
      const summary = await resolveStorageSummary(transaction, condominiumId)
      if (!summary) return { kind: "not-found" as const }
      const projectedBytes =
        summary.usedBytes - existing.sizeBytes + input.bytes.byteLength
      if (
        summary.storageLimitBytes !== null &&
        projectedBytes > summary.storageLimitBytes
      ) {
        return { kind: "quota-exceeded" as const, storage: summary }
      }

      const [updated] = await transaction
        .update(condominiumFiles)
        .set({
          storageKey: nextStorageKey,
          mimeType: nextMimeType,
          sizeBytes: input.bytes.byteLength,
          updatedByUserId: userId,
          updatedAt: new Date(),
        })
        .where(eq(condominiumFiles.id, existing.id))
        .returning()

      return { kind: "ok" as const, updated }
    })

    if (txResult.kind !== "ok") {
      await driver.delete(nextStorageKey)
      return txResult
    }

    if (existing.storageKey && existing.storageKey !== nextStorageKey) {
      await driver.delete(existing.storageKey).catch(() => {})
    }

    const [item] = await hydrateItems(db, condominiumId, [txResult.updated])
    return { kind: "ok" as const, item }
  } catch (error) {
    await driver.delete(nextStorageKey)
    throw error
  }
}
