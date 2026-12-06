import type { RefObject } from "react"
import { FileUp, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Frame, FramePanel } from "@/components/reui/frame"
import { FileType, getFileType } from "@/components/reui/file-type"

export function FilialImportFilePicker({
  file,
  inputRef,
  loading,
  applying,
  onFileSelect,
}: {
  file: File | null
  inputRef: RefObject<HTMLInputElement | null>
  loading: boolean
  applying: boolean
  onFileSelect: (file?: File) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <FileType
            type={file ? getFileType(file.name) : "xlsx"}
            size="sm"
            aria-hidden="true"
          />
          <div className="grid min-w-0 gap-0.5">
            <p className="truncate text-sm font-medium">
              {file?.name ?? "Reporte de filiales XLSX"}
            </p>
            <p className="text-xs text-muted-foreground">
              Una hoja visible · máximo 10 MB
            </p>
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(event) => onFileSelect(event.currentTarget.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          disabled={loading || applying}
        >
          {loading ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <FileUp aria-hidden="true" />
          )}
          {file ? "Elegir otro archivo" : "Seleccionar archivo"}
        </Button>
      </FramePanel>
    </Frame>
  )
}
