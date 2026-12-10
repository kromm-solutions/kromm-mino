import { useEffect, useRef, useState } from "react"
import { CheckCircle2, LoaderCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ImportPreview } from "../services/filiales-api"
import {
  applyFilialWorkbook,
  previewFilialWorkbook,
} from "../services/filiales-api"
import { FilialImportFilePicker } from "./filial-import-file-picker"
import { FilialImportPreview } from "./filial-import-preview"

export function FilialImportDialog({
  condominiumId,
  open,
  onOpenChange,
  onApplied,
}: {
  condominiumId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onApplied: () => Promise<void>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const previewRequestSequence = useRef(0)

  useEffect(() => {
    previewRequestSequence.current += 1
    setFile(null)
    setPreview(null)
    setLoadingPreview(false)
    setError(null)
    setSuccess(null)
    if (inputRef.current) inputRef.current.value = ""
  }, [open, condominiumId])

  async function selectFile(nextFile?: File) {
    if (!nextFile) return
    const requestId = ++previewRequestSequence.current
    setFile(nextFile)
    setPreview(null)
    setError(null)
    setSuccess(null)
    setLoadingPreview(true)
    try {
      const nextPreview = await previewFilialWorkbook(condominiumId, nextFile)
      if (requestId === previewRequestSequence.current) {
        setPreview(nextPreview)
      }
    } catch (cause) {
      if (requestId === previewRequestSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudo revisar el archivo."
        )
      }
    } finally {
      if (requestId === previewRequestSequence.current) {
        setLoadingPreview(false)
      }
    }
  }

  async function applyImport() {
    if (!preview?.previewToken) return
    setApplying(true)
    setError(null)
    try {
      const result = await applyFilialWorkbook(
        condominiumId,
        preview.previewToken
      )
      setSuccess(
        `Importación aplicada: ${result.changedRows} filial${result.changedRows === 1 ? "" : "es"} actualizada${result.changedRows === 1 ? "" : "s"}.`
      )
      setPreview(null)
      setFile(null)
      if (inputRef.current) inputRef.current.value = ""
      try {
        await onApplied()
      } catch {
        setError(
          "La importación se aplicó, pero no se pudo actualizar la lista. Recarga la página para ver los cambios."
        )
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo aplicar la importación."
      )
    } finally {
      setApplying(false)
    }
  }

  function resetPreview() {
    setFile(null)
    setPreview(null)
    setError(null)
    setSuccess(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(92dvh,820px)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Importar datos de filiales</DialogTitle>
          <DialogDescription>
            Selecciona el reporte XLSX, revisa cada cambio y confirma la
            actualización.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <FilialImportFilePicker
            file={file}
            inputRef={inputRef}
            loading={loadingPreview}
            applying={applying}
            onFileSelect={(nextFile) => void selectFile(nextFile)}
          />

          {loadingPreview && (
            <p
              className="flex items-center gap-2 text-sm text-muted-foreground"
              role="status"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              Revisando filas y coeficientes…
            </p>
          )}

          {preview && <FilialImportPreview preview={preview} />}

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-md border border-emerald-600/25 bg-emerald-600/5 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300"
            >
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
              {success}
            </p>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={resetPreview}
            disabled={!file && !preview}
          >
            <RefreshCw aria-hidden="true" />
            Limpiar
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </Button>
            <Button
              type="button"
              onClick={() => void applyImport()}
              disabled={
                applying ||
                !preview?.previewToken ||
                !preview.totalReady ||
                preview.issues.length > 0 ||
                !(preview.changedRows ?? 0)
              }
            >
              {applying ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <CheckCircle2 aria-hidden="true" />
              )}
              Aplicar cambios
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
