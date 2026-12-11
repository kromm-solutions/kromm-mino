export type ChecklistTask = {
  id: string
  position: number
  title: string
  instructions: string | null
}

export type ChecklistVersion = {
  id: string
  version: number
  name: string
  description: string | null
  status: "draft" | "active" | "retired"
  activatedAt: string | null
  createdAt: string
  tasks: ChecklistTask[]
}

export type Checklist = {
  id: string
  createdAt: string
  updatedAt: string
  versions: ChecklistVersion[]
}

export type ChecklistInput = {
  name: string
  description: string | null
  tasks: { title: string; instructions: string | null }[]
}

export type ChecklistRunSummary = {
  run: {
    id: string
    checklistId: string
    status: "in_progress" | "completed"
    startedAt: string
    completedAt: string | null
  }
  name: string
  version: number
}

export type ChecklistRun = {
  run: ChecklistRunSummary["run"]
  name: string
  version: number
  tasks: {
    id: string
    position: number
    title: string
    instructions: string | null
    result: "unmarked" | "complete" | "incident"
    incidentReason: string | null
    markedAt: string | null
  }[]
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  })
  const payload = (await response.json()) as { data?: T; error?: string }
  if (!response.ok || payload.data === undefined) {
    throw new Error(payload.error ?? "No se pudo completar la operación.")
  }
  return payload.data
}

function basePath(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}/checklists`
}

export function listChecklists(condominiumId: string) {
  return request<Checklist[]>(basePath(condominiumId))
}

export function createChecklist(condominiumId: string, input: ChecklistInput) {
  return request<{ checklist: { id: string }; version: ChecklistVersion }>(
    basePath(condominiumId),
    { method: "POST", body: JSON.stringify(input) }
  )
}

export function createDraftVersion(
  condominiumId: string,
  checklistId: string,
  input: ChecklistInput
) {
  return request<ChecklistVersion>(
    `${basePath(condominiumId)}/${encodeURIComponent(checklistId)}`,
    { method: "PATCH", body: JSON.stringify(input) }
  )
}

export function activateDraft(condominiumId: string, checklistId: string) {
  return request<ChecklistVersion>(
    `${basePath(condominiumId)}/${encodeURIComponent(checklistId)}/activate`,
    { method: "POST" }
  )
}

export function archiveChecklist(condominiumId: string, checklistId: string) {
  return request<{ archived: true }>(
    `${basePath(condominiumId)}/${encodeURIComponent(checklistId)}`,
    { method: "DELETE" }
  )
}

export function listChecklistRuns(condominiumId: string) {
  return request<ChecklistRunSummary[]>(`${basePath(condominiumId)}/runs`)
}

export async function startChecklistRun(
  condominiumId: string,
  checklistId: string
) {
  return request<{ run: { id: string } }>(
    `${basePath(condominiumId)}/${encodeURIComponent(checklistId)}/runs`,
    { method: "POST" }
  )
}

export function getChecklistRun(condominiumId: string, runId: string) {
  return request<ChecklistRun>(
    `${basePath(condominiumId)}/runs/${encodeURIComponent(runId)}`
  )
}

export function markChecklistRunTask(
  condominiumId: string,
  runId: string,
  taskId: string,
  result:
    { result: "complete" } | { result: "incident"; incidentReason: string }
) {
  return request<{ task: ChecklistRun["tasks"][number] }>(
    `${basePath(condominiumId)}/runs/${encodeURIComponent(runId)}/tasks/${encodeURIComponent(taskId)}`,
    { method: "PATCH", body: JSON.stringify(result) }
  )
}
