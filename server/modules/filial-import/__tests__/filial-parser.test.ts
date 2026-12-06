import ExcelJS from "exceljs"
import { describe, expect, it } from "vitest"
import { parseFilialImportWorkbook } from "../parser"

async function buildWorkbookBytes(configure: (wb: ExcelJS.Workbook) => void) {
  const workbook = new ExcelJS.Workbook()
  configure(workbook)
  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer)
}

describe("filial XLSX parser", () => {
  it("parses valid filial rows including condominium ID, code, area and coefficient", async () => {
    const condominiumId = "11111111-1111-4111-8111-111111111111"
    const bytes = await buildWorkbookBytes((wb) => {
      const sheet = wb.addWorksheet("Filiales")
      sheet.addRow([
        "ID Condominio",
        "Código de filial",
        "Tamaño m2",
        "Coeficiente",
      ])
      sheet.addRow([condominiumId, "F-101", 85.5, 0.025])
      sheet.addRow([condominiumId, "F-102", "110.00", "0.0315"])
    })

    const result = await parseFilialImportWorkbook(bytes)
    expect(result.kind).toBe("ok")
    if (result.kind === "ok") {
      expect(result.rows).toHaveLength(2)
      expect(result.rows[0]).toMatchObject({
        rowNumber: 2,
        condominiumId,
        code: "F-101",
      })
    }
  })

  it("rejects empty files and workbooks with multiple visible sheets", async () => {
    const emptyResult = await parseFilialImportWorkbook(new Uint8Array())
    expect(emptyResult.kind).toBe("invalid-file")

    const multiSheetBytes = await buildWorkbookBytes((wb) => {
      wb.addWorksheet("Hoja 1").addRow(["Código de filial"])
      wb.addWorksheet("Hoja 2").addRow(["Código de filial"])
    })
    const multiSheetResult = await parseFilialImportWorkbook(multiSheetBytes)
    expect(multiSheetResult.kind).toBe("invalid-file")
  })
})
