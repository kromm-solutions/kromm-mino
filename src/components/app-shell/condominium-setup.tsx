import { useState, type FormEvent } from "react"
import { useNavigate } from "@tanstack/react-router"
import { Building2, CheckCircle2, LoaderCircle } from "lucide-react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Frame,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"

export function CondominiumSetup() {
  const { createCondominium } = useCondominium()
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState(false)

  const isValid = name.trim().length >= 2

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createCondominium(name.trim())
      setCreated(true)
      await new Promise((resolve) => setTimeout(resolve, 900))
      navigate({ to: "/" })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo crear el condominio."
      )
    } finally {
      setSaving(false)
    }
  }

  if (created) {
    return (
      <Frame spacing="sm">
        <FramePanel className="flex flex-col items-center justify-center gap-4 p-8 text-center">
          <IconTile variant="solid" size="lg" className="text-success">
            <CheckCircle2 aria-hidden="true" />
          </IconTile>
          <div className="grid gap-1">
            <FrameTitle className="text-lg">
              Espacio de trabajo creado
            </FrameTitle>
            <FrameDescription>
              Tu condominio está listo. Organiza unidades, solicitudes y
              reservas.
            </FrameDescription>
          </div>
          <Button
            onClick={() => navigate({ to: "/" })}
            className="w-full sm:w-auto"
          >
            Ir al panel
          </Button>
        </FramePanel>
      </Frame>
    )
  }

  return (
    <Frame spacing="sm">
      <FramePanel className="grid max-w-xl gap-4">
        <IconTile variant="frame" size="lg" aria-hidden="true">
          <Building2 />
        </IconTile>
        <div className="grid gap-1">
          <FrameTitle className="text-lg">
            Crea tu espacio de trabajo
          </FrameTitle>
          <FrameDescription>
            Registra el condominio para empezar a organizar unidades,
            solicitudes y reservas.
          </FrameDescription>
        </div>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_auto]"
          onSubmit={handleSubmit}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            placeholder="Nombre del condominio"
            aria-label="Nombre del condominio"
            minLength={2}
            maxLength={120}
            required
            disabled={saving}
          />
          <Button
            type="submit"
            disabled={saving || !isValid}
            className="w-full sm:w-auto"
          >
            {saving ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Building2 aria-hidden="true" />
            )}
            Crear condominio
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {!error && !isValid && name.length > 0 && (
          <p className="text-xs text-muted-foreground">
            El nombre debe tener al menos 2 caracteres.
          </p>
        )}
      </FramePanel>
    </Frame>
  )
}
