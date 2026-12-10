import { AlertCircle } from "lucide-react"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import type { ImportPreview } from "../services/filiales-api"

export function FilialImportPreview({ preview }: { preview: ImportPreview }) {
  return (
    <>
      <Frame>
        <FramePanel>
          <FrameHeader>
            <FrameTitle>Resumen de la vista previa</FrameTitle>
            <FrameDescription>
              {preview.rowCount} filas · {preview.changedRows ?? 0} con cambios
              · {preview.unchangedRows ?? 0} sin cambios
            </FrameDescription>
          </FrameHeader>
          <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
            <Summary
              label="Coeficiente total"
              value={`${preview.totalCoefficient}%`}
            />
            <Summary
              label="Validación"
              value={preview.totalReady ? "Suma correcta" : "Revisar suma"}
              tone={preview.totalReady ? "success" : "warning"}
            />
          </div>
          {!preview.totalReady && (
            <p className="mx-4 mb-4 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
              Los coeficientes no suman 100 %. Comprueba el total antes de
              aplicar el reporte.
            </p>
          )}
        </FramePanel>

        <FramePanel className="p-0">
          <div className="max-h-64 overflow-auto">
            <div className="min-w-[560px]">
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground">
                <span>Fila / código</span>
                <span>Área actual</span>
                <span>Área propuesta</span>
                <span>Coeficiente propuesto</span>
              </div>
              {preview.rows.slice(0, 12).map((row) => (
                <div
                  key={`${row.rowNumber}-${row.code}`}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-3 border-b px-4 py-2.5 text-sm last:border-b-0"
                >
                  <span className="truncate">
                    <span className="block font-medium">
                      {row.code || "Sin código"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Fila {row.rowNumber}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    {row.current?.area ?? "—"} m²
                  </span>
                  <span>{row.proposed?.area ?? "—"} m²</span>
                  <span>{row.proposed?.coefficient ?? "—"}%</span>
                </div>
              ))}
            </div>
          </div>
          {preview.rows.length > 12 && (
            <p className="border-t px-4 py-2 text-xs text-muted-foreground">
              Mostrando 12 de {preview.rows.length} filas.
            </p>
          )}
        </FramePanel>
      </Frame>

      {preview.issues.length > 0 && (
        <Frame>
          <FramePanel>
            <FrameHeader>
              <FrameTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle aria-hidden="true" className="size-4" />
                {preview.issues.length} problemas que debes corregir
              </FrameTitle>
              <FrameDescription>
                No se puede aplicar el reporte mientras haya errores.
              </FrameDescription>
            </FrameHeader>
            <ul className="grid gap-2 px-4 pb-4 text-sm">
              {preview.issues.slice(0, 12).map((issue, index) => (
                <li key={`${issue.rowNumber}-${issue.field}-${index}`}>
                  Fila {issue.rowNumber} · {issue.code || "Sin código"}:{" "}
                  {issue.message}
                </li>
              ))}
            </ul>
            {preview.issues.length > 12 && (
              <p className="px-4 pb-4 text-xs text-muted-foreground">
                Mostrando 12 de {preview.issues.length} problemas.
              </p>
            )}
          </FramePanel>
        </Frame>
      )}
    </>
  )
}

function Summary({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: string
  tone?: "default" | "success" | "warning"
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={
          tone === "success"
            ? "text-sm font-medium text-emerald-700 dark:text-emerald-300"
            : tone === "warning"
              ? "text-sm font-medium text-amber-800 dark:text-amber-300"
              : "text-sm font-medium"
        }
      >
        {value}
      </span>
    </div>
  )
}
