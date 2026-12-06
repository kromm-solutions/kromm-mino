import ExcelJS from "exceljs"
import { Buffer } from "node:buffer"

export type ParsedFilialRow = {
  rowNumber: number
  condominiumId: string
  code: string
  area: string | null
  coefficient: string | null
}

export type FilialImportParseResult =
  | { kind: "ok"; rows: ParsedFilialRow[] }
  | { kind: "invalid-file"; message: string }

const maximumRows = 5_000
const maximumFileBytes = 10 * 1024 * 1024

export async function parseFilialImportWorkbook(
  bytes: Uint8Array
): Promise<FilialImportParseResult> {
  if (bytes.byteLength === 0 || bytes.byteLength > maximumFileBytes) {
    return {
      kind: "invalid-file",
      message: "El archivo está vacío o excede 10 MB.",
    }
  }

  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(
      Buffer.from(bytes) as unknown as Parameters<typeof workbook.xlsx.load>[0]
    )
  } catch {
    return { kind: "invalid-file", message: "No se pudo leer el archivo XLSX." }
  }

  const worksheet = workbook.worksheets.find(
    (sheet) => sheet.state === "visible"
  )
  if (
    !worksheet ||
    workbook.worksheets.filter((sheet) => sheet.state === "visible").length !==
      1
  ) {
    return {
      kind: "invalid-file",
      message: "El archivo debe tener una sola hoja visible.",
    }
  }

  let headerRow = 0
  let headers = new Map<string, number>()
  for (
    let rowNumber = 1;
    rowNumber <= Math.min(worksheet.rowCount, 10);
    rowNumber += 1
  ) {
    const row = worksheet.getRow(rowNumber)
    const candidate = new Map<string, number>()
    row.eachCell({ includeEmpty: false }, (cell, columnNumber) => {
      const header = normalizeHeader(cell.text)
      if (header) candidate.set(header, columnNumber)
    })
    if (
      findHeader(candidate, [
        "code",
        "codigo",
        "codigodefilial",
        "codigofilial",
      ]) !== undefined
    ) {
      headerRow = rowNumber
      headers = candidate
      break
    }
  }

  if (!headerRow) {
    return {
      kind: "invalid-file",
      message: "No se encontró la fila de encabezados del reporte.",
    }
  }

  const codeColumn = findHeader(headers, [
    "codigodefilial",
    "codigofilial",
    "code",
    "codigo",
  ])
  const areaColumn = findHeader(headers, [
    "tamañom2",
    "tamañoenm2",
    "tamanoenm",
    "tamanom",
    "area",
    "aream2",
  ])
  const coefficientColumn = findHeader(headers, [
    "coeficienteporcentual",
    "coeficiente",
    "coefficient",
  ])
  const condominiumColumn = findHeader(headers, [
    "condominiumid",
    "idcondominio",
    "condominioid",
  ])
  if (
    codeColumn === undefined ||
    areaColumn === undefined ||
    coefficientColumn === undefined
  ) {
    return {
      kind: "invalid-file",
      message:
        "El reporte requiere Código de filial, Tamaño en m² y Coeficiente porcentual.",
    }
  }

  const metadataCondominiumId =
    condominiumColumn === undefined
      ? findCondominiumMetadata(worksheet, headerRow - 1)
      : null
  if (condominiumColumn === undefined && metadataCondominiumId === null) {
    return {
      kind: "invalid-file",
      message: "El reporte no incluye un identificador estable del condominio.",
    }
  }

  const rows: ParsedFilialRow[] = []
  for (
    let rowNumber = headerRow + 1;
    rowNumber <= worksheet.rowCount;
    rowNumber += 1
  ) {
    const row = worksheet.getRow(rowNumber)
    if (isBlankRow(row)) continue
    if (rows.length >= maximumRows) {
      return {
        kind: "invalid-file",
        message: `El archivo supera el máximo de ${maximumRows} filas.`,
      }
    }

    const rawCode = row.getCell(codeColumn).value
    const code = typeof rawCode === "string" ? rawCode.trim() : ""
    const condominiumId =
      condominiumColumn === undefined
        ? (metadataCondominiumId ?? "")
        : readText(row.getCell(condominiumColumn).value)

    rows.push({
      rowNumber,
      condominiumId,
      code,
      area: readDecimal(row.getCell(areaColumn).value),
      coefficient: readDecimal(row.getCell(coefficientColumn).value),
    })
  }

  if (!rows.length)
    return {
      kind: "invalid-file",
      message: "El reporte no contiene filas para importar.",
    }
  return { kind: "ok", rows }
}

function normalizeHeader(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
}

function findHeader(headers: Map<string, number>, aliases: string[]) {
  for (const alias of aliases) {
    const column = headers.get(normalizeHeader(alias))
    if (column !== undefined) return column
  }
  return undefined
}

function findCondominiumMetadata(
  worksheet: ExcelJS.Worksheet,
  beforeHeaderRows: number
) {
  for (let rowNumber = 1; rowNumber <= beforeHeaderRows; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber)
    const ids: string[] = []
    row.eachCell({ includeEmpty: false }, (cell, columnNumber) => {
      const key = normalizeHeader(readText(cell.value))
      if (["condominiumid", "idcondominio", "condominioid"].includes(key)) {
        ids.push(readText(row.getCell(columnNumber + 1).value))
      }
    })
    const id = ids.find((candidate) => candidate.length > 0)
    if (id) return id
  }
  return null
}

function readText(value: ExcelJS.CellValue) {
  if (typeof value === "string") return value.trim()
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return ""
}

function readDecimal(value: ExcelJS.CellValue): string | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "number" && Number.isFinite(value)) {
    return expandScientificNotation(String(value))
  }
  if (typeof value === "string") return value.trim().replace(",", ".")
  return "[invalid-cell]"
}

function expandScientificNotation(value: string) {
  const normalizedValue = value.toLowerCase()
  const exponentIndex = normalizedValue.indexOf("e")
  if (exponentIndex < 0) return value
  const mantissa = normalizedValue.slice(0, exponentIndex)
  const exponentText = normalizedValue.slice(exponentIndex + 1)
  const exponent = Number(exponentText)
  const [integer = "0", fraction = ""] = mantissa.split(".")
  const digits = `${integer}${fraction}`
  const decimalPosition = integer.length + exponent
  if (decimalPosition <= 0) return `0.${"0".repeat(-decimalPosition)}${digits}`
  if (decimalPosition >= digits.length) {
    return `${digits}${"0".repeat(decimalPosition - digits.length)}`
  }
  return `${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`
}

function isBlankRow(row: ExcelJS.Row) {
  return Object.values(row.values).every(
    (value) => value === null || value === undefined || value === ""
  )
}
