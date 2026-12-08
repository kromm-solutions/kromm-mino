import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Building2, FileUp, LoaderCircle, Plus } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { Button } from "@/components/ui/button"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { FilialDirectory } from "./filial-directory"
import { FilialImportDialog } from "./filial-import-dialog"
import { type Filial, listFiliales } from "./filiales-api"
import { FilialSummary } from "./filial-summary"
import { UnitFormDialog } from "./unit-form-dialog"

export function FilialesPage() {
  const {
    activeCondominium,
    activeCondominiumId,
    isLoading: condominiumsLoading,
    error: condominiumError,
  } = useCondominium()
  const [filiales, setFiliales] = useState<Filial[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [editingFilial, setEditingFilial] = useState<Filial | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const requestSequence = useRef(0)

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current
    if (!activeCondominiumId) {
      setFiliales([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const nextFiliales = await listFiliales(activeCondominiumId)
      if (requestId === requestSequence.current) setFiliales(nextFiliales)
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar las filiales."
        )
        setFiliales([])
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [activeCondominiumId])

  useEffect(() => {
    setFiliales([])
    setQuery("")
    void refresh()
  }, [activeCondominiumId, refresh])

  const filteredFiliales = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es")
    if (!normalizedQuery) return filiales
    return filiales.filter((filial) =>
      [filial.code, filial.building, filial.number]
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalizedQuery)
    )
  }, [filiales, query])

  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"

  function startCreate() {
    setEditingFilial(null)
    setFormOpen(true)
  }

  function startEdit(filial: Filial) {
    setEditingFilial(filial)
    setFormOpen(true)
  }

  if (condominiumsLoading) {
    return (
      <div className="mx-auto grid min-h-64 w-full max-w-6xl place-items-center p-4 sm:p-6 lg:p-8">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Cargando tu espacio…
        </p>
      </div>
    )
  }

  if (!activeCondominiumId) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <Frame>
          <FramePanel className="grid justify-items-start gap-4">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Building2 />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Aún no hay un condominio seleccionado
              </h1>
              <p className="text-sm text-muted-foreground">
                {condominiumError ??
                  "Crea o selecciona un condominio para administrar sus filiales."}
              </p>
            </div>
          </FramePanel>
        </Frame>
      </div>
    )
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Building2 />
            </IconTile>
            <div className="grid gap-0.5">
              <h1 className="text-2xl font-semibold tracking-tight">
                Filiales
              </h1>
              <p className="text-sm text-muted-foreground">
                Unidades residenciales de {activeCondominium?.name}.
              </p>
            </div>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setImportOpen(true)}>
                <FileUp aria-hidden="true" />
                Importar XLSX
              </Button>
              <Button onClick={startCreate}>
                <Plus aria-hidden="true" />
                Nueva filial
              </Button>
            </div>
          )}
        </header>

        <FilialSummary filiales={filiales} />

        <FilialDirectory
          filiales={filiales}
          filteredFiliales={filteredFiliales}
          loading={loading}
          error={error}
          query={query}
          canManage={canManage}
          onQueryChange={setQuery}
          onRefresh={() => void refresh()}
          onCreate={startCreate}
          onImport={() => setImportOpen(true)}
          onEdit={startEdit}
        />
      </div>

      <UnitFormDialog
        condominiumId={activeCondominiumId}
        filial={editingFilial}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={refresh}
      />
      {canManage && (
        <FilialImportDialog
          condominiumId={activeCondominiumId}
          open={importOpen}
          onOpenChange={setImportOpen}
          onApplied={refresh}
        />
      )}
    </>
  )
}
