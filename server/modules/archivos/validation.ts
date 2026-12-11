import { z } from "zod"

export const MAX_SINGLE_UPLOAD_BYTES = 25 * 1024 * 1024 // 25 MB

export const fileNameSchema = z
  .string()
  .trim()
  .min(1, "Ingresa un nombre válido.")
  .max(200, "El nombre no puede superar 200 caracteres.")
  .refine((name) => name !== "." && name !== ".." && !/[\\/\0]/.test(name), {
    message: "El nombre contiene caracteres no permitidos.",
  })

export const listFilesViewSchema = z.enum([
  "folder",
  "recent",
  "favorites",
  "trash",
  "shared",
])

export const listFilesQuerySchema = z.object({
  view: listFilesViewSchema.default("folder"),
  parentId: z.uuid().nullable().optional(),
})

export const createFolderSchema = z.object({
  kind: z.literal("folder").default("folder"),
  name: fileNameSchema,
  parentId: z.uuid().nullable().optional(),
})

export const patchFileSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("rename"),
    name: fileNameSchema,
  }),
  z.object({
    action: z.literal("favorite"),
    isFavorite: z.boolean(),
  }),
  z.object({
    action: z.literal("trash"),
    trashed: z.boolean(),
  }),
])

export const saveVersionJsonSchema = z.object({
  content: z.string().max(10 * 1024 * 1024),
  mimeType: z.string().trim().min(1).max(180).optional(),
})

export function extractFileExtension(fileName: string): string {
  const trimmed = fileName.trim()
  const dotIndex = trimmed.lastIndexOf(".")
  if (dotIndex <= 0 || dotIndex === trimmed.length - 1) return ""
  return trimmed
    .slice(dotIndex + 1)
    .toLowerCase()
    .slice(0, 32)
}

export function normalizeMimeType(
  rawMimeType: string | null | undefined,
  extension: string
): string {
  const cleaned = rawMimeType?.split(";")[0]?.trim().toLowerCase()
  if (cleaned && cleaned !== "application/octet-stream") {
    return cleaned.slice(0, 180)
  }
  switch (extension) {
    case "md":
      return "text/markdown"
    case "txt":
      return "text/plain"
    case "csv":
      return "text/csv"
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    case "xls":
      return "application/vnd.ms-excel"
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    case "pdf":
      return "application/pdf"
    default:
      return "application/octet-stream"
  }
}

export function sanitizeDownloadFilename(name: string): string {
  return name.replace(/["\\\r\n/]/g, "_").trim() || "archivo"
}

export function isFolderNameAllowed(name: string): boolean {
  return fileNameSchema.safeParse(name).success
}

export function resolveStorageQuota(input: {
  storageLimitOverrideBytes: number | null
  planMaxStorageBytes: number | null
  hasAssignedPlan: boolean
  fallbackMaxStorageBytes: number | null
  hasFallbackPlan: boolean
  defaultFallbackStorageBytes: number
}): number | null {
  if (input.storageLimitOverrideBytes !== null) {
    return input.storageLimitOverrideBytes
  }
  if (input.hasAssignedPlan) return input.planMaxStorageBytes
  if (input.hasFallbackPlan) return input.fallbackMaxStorageBytes
  return input.defaultFallbackStorageBytes
}

export type ListFilesView = z.infer<typeof listFilesViewSchema>
export type CreateFolderInput = z.infer<typeof createFolderSchema>
export type PatchFileInput = z.infer<typeof patchFileSchema>
export type SaveVersionJsonInput = z.infer<typeof saveVersionJsonSchema>
