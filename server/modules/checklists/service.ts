import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm"
import { getDatabase } from "@server/db"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import {
  checklistAuditEvents,
  checklistRunTasks,
  checklistRuns,
  checklistVersionTasks,
  checklistVersions,
  checklists,
} from "@server/db/schema/checklists"
import type {
  ChecklistDraftInput,
  CreateChecklistInput,
  MarkChecklistTaskInput,
} from "./validation"

type Role = "owner" | "manager" | "resident" | "finance" | "security"

function canManage(role: Role) {
  return role === "owner" || role === "manager"
}

function canOperate(role: Role) {
  return canManage(role) || role === "security"
}

function canRead(role: Role) {
  return canOperate(role)
}

async function writeTasks(
  transaction: Parameters<
    Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]
  >[0],
  versionId: string,
  tasks: ChecklistDraftInput["tasks"]
) {
  if (tasks.length === 0) return
  await transaction.insert(checklistVersionTasks).values(
    tasks.map((task, index) => ({
      versionId,
      position: index + 1,
      title: task.title,
      instructions: task.instructions ?? null,
    }))
  )
}

async function appendAudit(
  transaction: Parameters<
    Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]
  >[0],
  event: {
    condominiumId: string
    actorUserId: string
    entityType: string
    entityId: string
    action: string
    details?: Record<string, unknown>
  }
) {
  await transaction.insert(checklistAuditEvents).values({
    ...event,
    details: event.details ?? {},
  })
}

async function activeMembership(condominiumId: string, userId: string) {
  return getCondominiumMembership(condominiumId, userId)
}

type ChecklistVersionWithTasks = typeof checklistVersions.$inferSelect & {
  tasks: (typeof checklistVersionTasks.$inferSelect)[]
}

async function versionsWithTasks(
  checklistIds: string[],
  includeDrafts: boolean
) {
  const grouped = new Map<string, ChecklistVersionWithTasks[]>()
  if (checklistIds.length === 0) return grouped

  const versions = await getDatabase()
    .select()
    .from(checklistVersions)
    .where(inArray(checklistVersions.checklistId, checklistIds))
    .orderBy(desc(checklistVersions.version))
  const visibleVersions = includeDrafts
    ? versions
    : versions.filter((version) => version.status === "active")
  const versionIds = visibleVersions.map((version) => version.id)
  const tasks = versionIds.length
    ? await getDatabase()
        .select()
        .from(checklistVersionTasks)
        .where(inArray(checklistVersionTasks.versionId, versionIds))
        .orderBy(asc(checklistVersionTasks.position))
    : []

  const tasksByVersion = new Map<string, typeof tasks>()
  for (const task of tasks) {
    const versionTasks = tasksByVersion.get(task.versionId) ?? []
    versionTasks.push(task)
    tasksByVersion.set(task.versionId, versionTasks)
  }

  for (const version of visibleVersions) {
    const checklistVersionRows = grouped.get(version.checklistId) ?? []
    checklistVersionRows.push({
      ...version,
      tasks: tasksByVersion.get(version.id) ?? [],
    })
    grouped.set(version.checklistId, checklistVersionRows)
  }

  return grouped
}

export async function listChecklists(condominiumId: string, userId: string) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canRead(membership.role)) return { kind: "forbidden" as const }

  const rows = await getDatabase()
    .select()
    .from(checklists)
    .where(
      and(
        eq(checklists.condominiumId, condominiumId),
        isNull(checklists.archivedAt)
      )
    )
    .orderBy(desc(checklists.updatedAt))

  const versions = await versionsWithTasks(
    rows.map((checklist) => checklist.id),
    canManage(membership.role)
  )
  const items = rows.map((checklist) => ({
    ...checklist,
    versions: versions.get(checklist.id) ?? [],
  }))
  return { kind: "ok" as const, checklists: items }
}

export async function getChecklist(
  condominiumId: string,
  checklistId: string,
  userId: string
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canRead(membership.role)) return { kind: "forbidden" as const }

  const checklist = await getDatabase()
    .select()
    .from(checklists)
    .where(
      and(
        eq(checklists.id, checklistId),
        eq(checklists.condominiumId, condominiumId),
        isNull(checklists.archivedAt)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!checklist) return { kind: "not-found" as const }

  const versions = await versionsWithTasks(
    [checklist.id],
    canManage(membership.role)
  )
  return {
    kind: "ok" as const,
    checklist: { ...checklist, versions: versions.get(checklist.id) ?? [] },
  }
}

export async function createChecklist(
  condominiumId: string,
  userId: string,
  input: CreateChecklistInput
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(stillActive.role)) return { kind: "forbidden" as const }

    const [checklist] = await transaction
      .insert(checklists)
      .values({ condominiumId, createdByUserId: userId, nextVersion: 2 })
      .returning()
    const [version] = await transaction
      .insert(checklistVersions)
      .values({
        checklistId: checklist.id,
        version: 1,
        name: input.name,
        description: input.description ?? null,
        status: "draft",
        createdByUserId: userId,
      })
      .returning()
    await writeTasks(transaction, version.id, input.tasks ?? [])
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist",
      entityId: checklist.id,
      action: "created",
      details: { version: 1, taskCount: input.tasks?.length ?? 0 },
    })
    return { kind: "ok" as const, checklist, version }
  })
}

export async function createDraftVersion(
  condominiumId: string,
  checklistId: string,
  userId: string,
  input: ChecklistDraftInput
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${checklistId}, 0))`
    )
    const checklist = await transaction
      .select()
      .from(checklists)
      .where(
        and(
          eq(checklists.id, checklistId),
          eq(checklists.condominiumId, condominiumId),
          isNull(checklists.archivedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!checklist) return { kind: "not-found" as const }
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(stillActive.role)) return { kind: "forbidden" as const }

    const versionNumber = checklist.nextVersion
    await transaction
      .update(checklistVersions)
      .set({ status: "retired" })
      .where(
        and(
          eq(checklistVersions.checklistId, checklistId),
          eq(checklistVersions.status, "draft")
        )
      )
    const [draft] = await transaction
      .insert(checklistVersions)
      .values({
        checklistId,
        version: versionNumber,
        name: input.name,
        description: input.description ?? null,
        status: "draft",
        createdByUserId: userId,
      })
      .returning()
    await writeTasks(transaction, draft.id, input.tasks)
    await transaction
      .update(checklists)
      .set({ nextVersion: versionNumber + 1, updatedAt: new Date() })
      .where(eq(checklists.id, checklistId))
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist",
      entityId: checklistId,
      action: "draft_version_created",
      details: { version: versionNumber, taskCount: input.tasks.length },
    })
    return { kind: "ok" as const, version: draft }
  })
}

export async function activateDraft(
  condominiumId: string,
  checklistId: string,
  userId: string
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${checklistId}, 0))`
    )
    const checklist = await transaction
      .select()
      .from(checklists)
      .where(
        and(
          eq(checklists.id, checklistId),
          eq(checklists.condominiumId, condominiumId),
          isNull(checklists.archivedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!checklist) return { kind: "not-found" as const }
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(stillActive.role)) return { kind: "forbidden" as const }

    const draft = await transaction
      .select()
      .from(checklistVersions)
      .where(
        and(
          eq(checklistVersions.checklistId, checklistId),
          eq(checklistVersions.version, checklist.nextVersion - 1),
          eq(checklistVersions.status, "draft")
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!draft) return { kind: "draft-not-found" as const }
    const taskCount = await transaction
      .select({ count: sql<number>`count(*)::int` })
      .from(checklistVersionTasks)
      .where(eq(checklistVersionTasks.versionId, draft.id))
      .then((rows) => rows.at(0))
    if (!taskCount || taskCount.count < 1) {
      return { kind: "tasks-required" as const }
    }

    const now = new Date()
    await transaction
      .update(checklistVersions)
      .set({ status: "retired" })
      .where(
        and(
          eq(checklistVersions.checklistId, checklistId),
          eq(checklistVersions.status, "active")
        )
      )
    const [version] = await transaction
      .update(checklistVersions)
      .set({
        status: "active",
        activatedAt: now,
        activatedByUserId: userId,
      })
      .where(eq(checklistVersions.id, draft.id))
      .returning()
    await transaction
      .update(checklists)
      .set({ updatedAt: now })
      .where(eq(checklists.id, checklistId))
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist_version",
      entityId: version.id,
      action: "activated",
      details: {
        checklistId,
        version: version.version,
        taskCount: taskCount.count,
      },
    })
    return { kind: "ok" as const, version }
  })
}

export async function archiveChecklist(
  condominiumId: string,
  checklistId: string,
  userId: string
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canManage(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${checklistId}, 0))`
    )
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canManage(stillActive.role)) return { kind: "forbidden" as const }
    const checklist = await transaction
      .update(checklists)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(checklists.id, checklistId),
          eq(checklists.condominiumId, condominiumId),
          isNull(checklists.archivedAt)
        )
      )
      .returning()
      .then((rows) => rows.at(0))
    if (!checklist) return { kind: "not-found" as const }
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist",
      entityId: checklistId,
      action: "archived",
    })
    return { kind: "ok" as const }
  })
}

export async function createRun(
  condominiumId: string,
  checklistId: string,
  userId: string
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canOperate(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${checklistId}, 0))`
    )
    const checklist = await transaction
      .select()
      .from(checklists)
      .where(
        and(
          eq(checklists.id, checklistId),
          eq(checklists.condominiumId, condominiumId),
          isNull(checklists.archivedAt)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!checklist) return { kind: "not-found" as const }
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canOperate(stillActive.role)) return { kind: "forbidden" as const }

    const version = await transaction
      .select()
      .from(checklistVersions)
      .where(
        and(
          eq(checklistVersions.checklistId, checklistId),
          eq(checklistVersions.status, "active")
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!version) return { kind: "not-active" as const }
    const tasks = await transaction
      .select()
      .from(checklistVersionTasks)
      .where(eq(checklistVersionTasks.versionId, version.id))
      .orderBy(asc(checklistVersionTasks.position))
    if (tasks.length === 0) return { kind: "tasks-required" as const }

    const [run] = await transaction
      .insert(checklistRuns)
      .values({
        condominiumId,
        checklistId,
        versionId: version.id,
        startedByUserId: userId,
      })
      .returning()
    await transaction.insert(checklistRunTasks).values(
      tasks.map((task) => ({
        runId: run.id,
        versionTaskId: task.id,
        position: task.position,
        title: task.title,
        instructions: task.instructions,
      }))
    )
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist_run",
      entityId: run.id,
      action: "started",
      details: { checklistId, versionId: version.id, version: version.version },
    })
    return { kind: "ok" as const, run, tasks }
  })
}

export async function listRuns(condominiumId: string, userId: string) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canRead(membership.role)) return { kind: "forbidden" as const }
  const runs = await getDatabase()
    .select({
      run: checklistRuns,
      name: checklistVersions.name,
      version: checklistVersions.version,
    })
    .from(checklistRuns)
    .innerJoin(
      checklistVersions,
      eq(checklistRuns.versionId, checklistVersions.id)
    )
    .where(eq(checklistRuns.condominiumId, condominiumId))
    .orderBy(desc(checklistRuns.startedAt))
    .limit(100)
  return { kind: "ok" as const, runs }
}

export async function getRun(
  condominiumId: string,
  runId: string,
  userId: string
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canRead(membership.role)) return { kind: "forbidden" as const }
  const run = await getDatabase()
    .select({
      run: checklistRuns,
      name: checklistVersions.name,
      version: checklistVersions.version,
    })
    .from(checklistRuns)
    .innerJoin(
      checklistVersions,
      eq(checklistRuns.versionId, checklistVersions.id)
    )
    .where(
      and(
        eq(checklistRuns.id, runId),
        eq(checklistRuns.condominiumId, condominiumId)
      )
    )
    .limit(1)
    .then((rows) => rows.at(0))
  if (!run) return { kind: "not-found" as const }
  const tasks = await getDatabase()
    .select()
    .from(checklistRunTasks)
    .where(eq(checklistRunTasks.runId, runId))
    .orderBy(asc(checklistRunTasks.position))
  return { kind: "ok" as const, run, tasks }
}

export async function markRunTask(
  condominiumId: string,
  runId: string,
  taskId: string,
  userId: string,
  input: MarkChecklistTaskInput
) {
  const membership = await activeMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (!canOperate(membership.role)) return { kind: "forbidden" as const }

  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${runId}, 0))`
    )
    const run = await transaction
      .select()
      .from(checklistRuns)
      .where(
        and(
          eq(checklistRuns.id, runId),
          eq(checklistRuns.condominiumId, condominiumId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!run) return { kind: "not-found" as const }
    const stillActive = await activeMembership(condominiumId, userId)
    if (!stillActive || stillActive.id !== membership.id) {
      return { kind: "not-found" as const }
    }
    if (!canOperate(stillActive.role)) return { kind: "forbidden" as const }
    if (run.status === "completed") return { kind: "run-completed" as const }

    const current = await transaction
      .select()
      .from(checklistRunTasks)
      .where(
        and(
          eq(checklistRunTasks.id, taskId),
          eq(checklistRunTasks.runId, runId)
        )
      )
      .limit(1)
      .then((rows) => rows.at(0))
    if (!current) return { kind: "task-not-found" as const }
    const incidentReason =
      input.result === "incident" ? input.incidentReason : null
    const now = new Date()
    const [task] = await transaction
      .update(checklistRunTasks)
      .set({
        result: input.result,
        incidentReason,
        markedByUserId: userId,
        markedAt: now,
        updatedAt: now,
      })
      .where(eq(checklistRunTasks.id, taskId))
      .returning()
    const remaining = await transaction
      .select({ id: checklistRunTasks.id })
      .from(checklistRunTasks)
      .where(
        and(
          eq(checklistRunTasks.runId, runId),
          eq(checklistRunTasks.result, "unmarked")
        )
      )
      .limit(1)
    let completedAt: Date | null = null
    if (remaining.length === 0) {
      completedAt = now
      await transaction
        .update(checklistRuns)
        .set({ status: "completed", completedAt })
        .where(eq(checklistRuns.id, runId))
    }
    await appendAudit(transaction, {
      condominiumId,
      actorUserId: userId,
      entityType: "checklist_run_task",
      entityId: task.id,
      action: "marked",
      details: {
        runId,
        result: input.result,
        incidentReason,
        previousResult: current.result,
        previousIncidentReason: current.incidentReason,
      },
    })
    if (completedAt) {
      await appendAudit(transaction, {
        condominiumId,
        actorUserId: userId,
        entityType: "checklist_run",
        entityId: runId,
        action: "completed",
      })
    }
    return { kind: "ok" as const, task, completedAt }
  })
}
