import type { Checklist } from "../services/checklists-api"

export function getActiveVersion(checklist: Checklist) {
  return (
    checklist.versions.find((version) => version.status === "active") ?? null
  )
}

export function getDraftVersion(checklist: Checklist) {
  return (
    checklist.versions.find((version) => version.status === "draft") ?? null
  )
}

export function formatChecklistDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}
