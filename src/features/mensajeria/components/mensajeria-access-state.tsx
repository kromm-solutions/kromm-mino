import { LoaderCircle, Mail } from "lucide-react"
import { PageLayout } from "@/components/app-shell/page-layout"
import { Frame, FramePanel } from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function MensajeriaAccessState({
  loading,
  condominiumId,
  condominiumError,
  canManage,
}: {
  loading: boolean
  condominiumId: string | null
  condominiumError: string | null
  canManage: boolean
}) {
  if (loading) {
    return (
      <PageLayout className="min-h-64 items-center justify-center">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Cargando tu espacio…
        </p>
      </PageLayout>
    )
  }

  if (!condominiumId) {
    return (
      <PageLayout>
        <Frame>
          <FramePanel className="grid justify-items-start gap-4">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Mail />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Aún no hay un condominio seleccionado
              </h1>
              <p className="text-sm text-muted-foreground">
                {condominiumError ??
                  "Selecciona un condominio para administrar sus comunicaciones."}
              </p>
            </div>
          </FramePanel>
        </Frame>
      </PageLayout>
    )
  }

  if (!canManage) {
    return (
      <PageLayout>
        <Frame>
          <FramePanel className="grid justify-items-start gap-3">
            <IconTile variant="frame" size="lg" aria-hidden="true">
              <Mail />
            </IconTile>
            <div className="grid gap-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Mensajería
              </h1>
              <p className="text-sm text-muted-foreground">
                Solo propietarios y administradores pueden preparar campañas de
                correo.
              </p>
            </div>
          </FramePanel>
        </Frame>
      </PageLayout>
    )
  }

  return null
}
