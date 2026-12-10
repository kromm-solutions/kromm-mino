export type Filial = {
  id: string
  building: string
  number: string
  code: string
  area: string
  coefficient: string
  status: "active" | "inactive"
  floor: number | null
  createdAt: string
}

export type FilialInput = {
  building: string
  number: string
  code: string
  area: string
  coefficient: string
  status: "active" | "inactive"
  floor: number | null
}

export type ImportIssue = {
  rowNumber: number
  code: string
  field: "condominiumId" | "code" | "area" | "coefficient"
  message: string
}

export type ImportPreview = {
  kind: "ok" | "invalid-rows"
  previewToken?: string
  expiresAt?: string
  fileName: string
  rowCount: number
  changedRows?: number
  unchangedRows?: number
  rows: Array<{
    rowNumber: number
    code: string
    current: { area: string; coefficient: string } | null
    proposed: { area: string; coefficient: string } | null
    changed: boolean
  }>
  issues: ImportIssue[]
  totalCoefficient: string
  totalReady: boolean
}

async function readPayload<T>(response: Response) {
  const payload = (await response.json()) as {
    data?: T
    error?: string
    issues?: Array<{ message?: string }>
  }
  if (!response.ok && !payload.data) {
    throw new Error(
      payload.issues
        ?.map((issue) => issue.message)
        .filter(Boolean)
        .join(" ") ||
        payload.error ||
        "No se pudo completar la operación."
    )
  }
  return payload
}

function condominiumPath(condominiumId: string) {
  return `/api/condominiums/${encodeURIComponent(condominiumId)}`
}

export async function listFiliales(condominiumId: string) {
  const response = await fetch(`${condominiumPath(condominiumId)}/units`)
  const payload = await readPayload<Filial[]>(response)
  return payload.data ?? []
}

export async function saveFilial(
  condominiumId: string,
  input: FilialInput,
  filialId?: string
) {
  const response = await fetch(
    `${condominiumPath(condominiumId)}/units${filialId ? `/${encodeURIComponent(filialId)}` : ""}`,
    {
      method: filialId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }
  )
  const payload = await readPayload<Filial>(response)
  if (!payload.data)
    throw new Error("La respuesta no incluyó la filial guardada.")
  return payload.data
}

export async function previewFilialWorkbook(condominiumId: string, file: File) {
  const form = new FormData()
  form.set("file", file)
  const response = await fetch(
    `${condominiumPath(condominiumId)}/filial-import/preview`,
    { method: "POST", body: form }
  )
  const payload = await readPayload<ImportPreview>(response)
  if (!payload.data)
    throw new Error("No se recibió la vista previa del archivo.")
  return payload.data
}

export async function applyFilialWorkbook(
  condominiumId: string,
  previewToken: string
) {
  const response = await fetch(
    `${condominiumPath(condominiumId)}/filial-import/apply`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ previewToken }),
    }
  )
  const payload = await readPayload<{
    rowCount: number
    changedRows: number
    unchangedRows: number
    totalCoefficient: string
    totalReady: boolean
  }>(response)
  if (!payload.data)
    throw new Error("No se recibió el resultado de la importación.")
  return payload.data
}
