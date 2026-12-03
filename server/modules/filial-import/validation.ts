import { z } from "zod"

export const applyFilialImportSchema = z.object({
  previewToken: z.string().min(1).max(8_000_000),
})

export const importedFilialCodeSchema = z.string().trim().min(1).max(120)
export const importedCondominiumIdSchema = z.uuid()
export const importedDecimalCellSchema = z.string().regex(/^\d+(?:\.\d+)?$/)

export type ApplyFilialImportInput = z.infer<typeof applyFilialImportSchema>
