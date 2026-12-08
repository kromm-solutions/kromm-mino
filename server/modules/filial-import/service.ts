import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { env } from "node:process"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { getDatabase } from "@server/db"
import { condominiumUnits } from "@server/db/schema/units"
import { getCondominiumMembership } from "@server/modules/condominiums/access"
import { parseFilialImportWorkbook, type ParsedFilialRow } from "./parser"
import {
  importedCondominiumIdSchema,
  importedDecimalCellSchema,
  importedFilialCodeSchema,
  type ApplyFilialImportInput,
} from "./validation"

const previewLifetimeMs = 15 * 60 * 1000
const decimalPattern = /^\d+(?:\.\d+)?$/

type UnitSnapshot = {
  id: string
  code: string
  area: string
  coefficient: string
  status: "active" | "inactive"
  building: string
  number: string
  floor: number | null
  updatedAt: Date
}

type ImportIssue = {
  rowNumber: number
  code: string
  field: "condominiumId" | "code" | "area" | "coefficient"
  message: string
}

const importTokenSchema = z.strictObject({
  version: z.literal(1),
  condominiumId: importedCondominiumIdSchema,
  expiresAt: z.number().int().positive(),
  snapshotHash: z.string().min(1),
  rowCount: z.number().int().nonnegative(),
  unchangedRows: z.number().int().nonnegative(),
  changes: z.array(
    z.strictObject({
      rowNumber: z.number().int().positive(),
      unitId: z.uuid(),
      code: importedFilialCodeSchema,
      area: importedDecimalCellSchema,
      coefficient: importedDecimalCellSchema,
    })
  ),
  totalCoefficient: importedDecimalCellSchema,
  totalReady: z.boolean(),
})

type ImportToken = z.infer<typeof importTokenSchema>

export async function previewFilialImport(
  condominiumId: string,
  userId: string,
  fileName: string,
  bytes: Uint8Array
) {
  const access = await getImportAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const parsed = await parseFilialImportWorkbook(bytes)
  if (parsed.kind !== "ok") {
    return { kind: "invalid-file" as const, message: parsed.message }
  }

  const fileIssues = validateFileRows(parsed.rows, condominiumId)
  const snapshot = await listUnitSnapshot(condominiumId)
  const byCode = new Map(snapshot.map((unit) => [unit.code, unit]))
  const issues = [...fileIssues]
  const seen = new Map<string, number>()
  const rows = parsed.rows.map((row) => {
    const previousRowNumber = seen.get(row.code)
    if (row.code && previousRowNumber !== undefined) {
      issues.push({
        rowNumber: row.rowNumber,
        code: row.code,
        field: "code",
        message: `Código duplicado; también aparece en la fila ${previousRowNumber}.`,
      })
    } else if (row.code) {
      seen.set(row.code, row.rowNumber)
    }

    const unit = byCode.get(row.code)
    if (row.code && !unit) {
      issues.push({
        rowNumber: row.rowNumber,
        code: row.code,
        field: "code",
        message: "El código no existe en este condominio.",
      })
    }

    const area = validateDecimal(row, "area", 2, null)
    const coefficient = validateDecimal(row, "coefficient", 10, "100")
    if (area.issue) issues.push(area.issue)
    if (coefficient.issue) issues.push(coefficient.issue)

    return {
      rowNumber: row.rowNumber,
      code: row.code,
      current: unit ? { area: unit.area, coefficient: unit.coefficient } : null,
      proposed: unit
        ? {
            area: area.value ?? unit.area,
            coefficient: coefficient.value ?? unit.coefficient,
          }
        : null,
      changed: Boolean(
        unit &&
        ((area.value !== null && area.value !== unit.area) ||
          (coefficient.value !== null &&
            coefficient.value !== unit.coefficient))
      ),
      unit,
      areaValue: area.value,
      coefficientValue: coefficient.value,
    }
  })

  const projectedById = new Map(
    snapshot.map((unit) => [unit.id, unit.coefficient])
  )
  for (const row of rows) {
    if (!row.unit) continue
    if (row.coefficientValue !== null) {
      projectedById.set(row.unit.id, row.coefficientValue)
    }
  }
  const totalScaled = [...projectedById.values()].reduce(
    (sum, coefficient) => sum + decimalToScaledInteger(coefficient, 10),
    0n
  )
  const totalCoefficient = scaledIntegerToDecimal(totalScaled, 10)
  const totalReady = abs(totalScaled - 100n * 10n ** 10n) <= 10n ** 4n

  if (issues.length) {
    return {
      kind: "invalid-rows" as const,
      fileName,
      rowCount: parsed.rows.length,
      rows: rows.map(
        ({
          unit: _unit,
          areaValue: _areaValue,
          coefficientValue: _coefficientValue,
          ...item
        }) => item
      ),
      issues,
      totalCoefficient,
      totalReady,
    }
  }

  const changes = rows.flatMap((row) => {
    if (!row.unit || !row.changed) return []
    return [
      {
        rowNumber: row.rowNumber,
        unitId: row.unit.id,
        code: row.code,
        area: row.areaValue ?? row.unit.area,
        coefficient: row.coefficientValue ?? row.unit.coefficient,
      },
    ]
  })
  const token = signImportToken({
    version: 1,
    condominiumId,
    expiresAt: Date.now() + previewLifetimeMs,
    snapshotHash: hashSnapshot(snapshot),
    rowCount: rows.length,
    unchangedRows: rows.length - changes.length,
    changes,
    totalCoefficient,
    totalReady,
  })

  return {
    kind: "ok" as const,
    previewToken: token,
    expiresAt: new Date(Date.now() + previewLifetimeMs).toISOString(),
    fileName,
    rowCount: rows.length,
    changedRows: changes.length,
    unchangedRows: rows.length - changes.length,
    rows: rows.map(
      ({
        unit: _unit,
        areaValue: _areaValue,
        coefficientValue: _coefficientValue,
        ...item
      }) => item
    ),
    totalCoefficient,
    totalReady,
  }
}

export async function applyFilialImport(
  condominiumId: string,
  userId: string,
  input: ApplyFilialImportInput
) {
  const access = await getImportAccess(condominiumId, userId)
  if (access.kind !== "ok") return access

  const payload = verifyImportToken(input.previewToken)
  if (!payload || payload.condominiumId !== condominiumId) {
    return { kind: "invalid-preview" as const }
  }
  if (payload.expiresAt <= Date.now())
    return { kind: "expired-preview" as const }

  try {
    return await getDatabase().transaction(
      async (transaction) => {
        const current = await transaction
          .select({
            id: condominiumUnits.id,
            code: condominiumUnits.code,
            area: condominiumUnits.area,
            coefficient: condominiumUnits.coefficient,
            status: condominiumUnits.status,
            building: condominiumUnits.building,
            number: condominiumUnits.number,
            floor: condominiumUnits.floor,
            updatedAt: condominiumUnits.updatedAt,
          })
          .from(condominiumUnits)
          .where(eq(condominiumUnits.condominiumId, condominiumId))
          .for("update")

        if (hashSnapshot(current) !== payload.snapshotHash) {
          return { kind: "stale-preview" as const }
        }

        const currentById = new Map(current.map((unit) => [unit.id, unit]))
        for (const change of payload.changes) {
          const unit = currentById.get(change.unitId)
          if (!unit || unit.code !== change.code) {
            return { kind: "stale-preview" as const }
          }
        }

        for (const change of payload.changes) {
          const updated = await transaction
            .update(condominiumUnits)
            .set({
              area: change.area,
              coefficient: change.coefficient,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(condominiumUnits.id, change.unitId),
                eq(condominiumUnits.condominiumId, condominiumId)
              )
            )
            .returning({ id: condominiumUnits.id })
          if (!updated.length) throw new Error("Filial update did not apply.")
        }

        return {
          kind: "ok" as const,
          rowCount: payload.rowCount,
          changedRows: payload.changes.length,
          unchangedRows: payload.unchangedRows,
          totalCoefficient: payload.totalCoefficient,
          totalReady: payload.totalReady,
        }
      },
      { isolationLevel: "serializable" }
    )
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : null
    if (code === "40001" || code === "23505") {
      return { kind: "stale-preview" as const }
    }
    throw error
  }
}

async function getImportAccess(condominiumId: string, userId: string) {
  const membership = await getCondominiumMembership(condominiumId, userId)
  if (!membership) return { kind: "not-found" as const }
  if (membership.role !== "owner" && membership.role !== "manager") {
    return { kind: "forbidden" as const }
  }
  return { kind: "ok" as const }
}

async function listUnitSnapshot(condominiumId: string) {
  return getDatabase()
    .select({
      id: condominiumUnits.id,
      code: condominiumUnits.code,
      area: condominiumUnits.area,
      coefficient: condominiumUnits.coefficient,
      status: condominiumUnits.status,
      building: condominiumUnits.building,
      number: condominiumUnits.number,
      floor: condominiumUnits.floor,
      updatedAt: condominiumUnits.updatedAt,
    })
    .from(condominiumUnits)
    .where(eq(condominiumUnits.condominiumId, condominiumId))
}

function validateFileRows(rows: ParsedFilialRow[], condominiumId: string) {
  const issues: ImportIssue[] = []
  for (const row of rows) {
    if (
      !importedCondominiumIdSchema.safeParse(row.condominiumId).success ||
      row.condominiumId !== condominiumId
    ) {
      issues.push({
        rowNumber: row.rowNumber,
        code: row.code,
        field: "condominiumId",
        message:
          "El identificador de origen no coincide con el condominio activo.",
      })
    }
    if (!importedFilialCodeSchema.safeParse(row.code).success) {
      issues.push({
        rowNumber: row.rowNumber,
        code: row.code,
        field: "code",
        message: "El código es obligatorio y admite hasta 120 caracteres.",
      })
    }
  }
  return issues
}

function validateDecimal(
  row: ParsedFilialRow,
  field: "area" | "coefficient",
  maxDecimals: number,
  maximum: string | null
) {
  const raw = row[field]
  if (raw === null) return { value: null as string | null, issue: null }
  if (
    raw === "[invalid-cell]" ||
    !importedDecimalCellSchema.safeParse(raw).success ||
    !decimalPattern.test(raw)
  ) {
    return {
      value: null,
      issue: {
        rowNumber: row.rowNumber,
        code: row.code,
        field,
        message: "Usa un número decimal no negativo con punto o coma decimal.",
      } satisfies ImportIssue,
    }
  }
  const decimalPlaces = raw.split(".")[1]?.length ?? 0
  const value = normalizeDecimal(raw, maxDecimals)
  if (decimalPlaces > maxDecimals) {
    return {
      value: null,
      issue: {
        rowNumber: row.rowNumber,
        code: row.code,
        field,
        message: `Este campo admite hasta ${maxDecimals} decimales.`,
      } satisfies ImportIssue,
    }
  }
  const integerDigits = value.split(".")[0]?.length ?? 0
  if (field === "area" && integerDigits > 10) {
    return {
      value: null,
      issue: {
        rowNumber: row.rowNumber,
        code: row.code,
        field,
        message: "El tamaño excede el rango admitido para el área.",
      } satisfies ImportIssue,
    }
  }
  if (
    maximum !== null &&
    decimalToScaledInteger(value, maxDecimals) >
      decimalToScaledInteger(maximum, maxDecimals)
  ) {
    return {
      value: null,
      issue: {
        rowNumber: row.rowNumber,
        code: row.code,
        field,
        message: `El valor máximo permitido es ${maximum}.`,
      } satisfies ImportIssue,
    }
  }
  return { value, issue: null }
}

function normalizeDecimal(value: string, scale: number) {
  const [integer = "0", fraction = ""] = value.split(".")
  return `${integer}.${fraction.padEnd(scale, "0")}`
}

function decimalToScaledInteger(value: string, scale: number) {
  const [integer = "0", fraction = ""] = value.split(".")
  return (
    BigInt(integer) * 10n ** BigInt(scale) +
    BigInt(fraction.padEnd(scale, "0").slice(0, scale) || "0")
  )
}

function scaledIntegerToDecimal(value: bigint, scale: number) {
  const negative = value < 0n
  const absolute = abs(value)
  const divider = 10n ** BigInt(scale)
  const fraction = String(absolute % divider)
    .padStart(scale, "0")
    .replace(/0+$/, "")
  return `${negative ? "-" : ""}${absolute / divider}${fraction ? `.${fraction}` : ""}`
}

function abs(value: bigint) {
  return value < 0n ? -value : value
}

function hashSnapshot(snapshot: UnitSnapshot[]) {
  const canonical = [...snapshot]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((unit) => [
      unit.id,
      unit.code,
      unit.area,
      unit.coefficient,
      unit.status,
      unit.building,
      unit.number,
      unit.floor,
      unit.updatedAt.toISOString(),
    ])
  return createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("base64url")
}

function signImportToken(payload: ImportToken) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url")
  return `${encoded}.${createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url")}`
}

function verifyImportToken(token: string): ImportToken | null {
  const [encoded, signature, ...extra] = token.split(".")
  if (!encoded || !signature || extra.length) return null
  const expected = createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest()
  let actual: Buffer
  try {
    actual = Buffer.from(signature, "base64url")
  } catch {
    return null
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return null
  try {
    const parsed = importTokenSchema.safeParse(
      JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"))
    )
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

function getSigningSecret() {
  const secret = env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.")
  }
  return secret
}
