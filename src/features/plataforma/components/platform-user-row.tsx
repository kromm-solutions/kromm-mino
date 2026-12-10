import { useState } from "react"
import { LoaderCircle } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { FieldError } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import type { PlatformUser } from "../services/plataforma-api"

export function PlatformUserRow({
  entry,
  isCurrentUser,
  onToggleAdmin,
}: {
  entry: PlatformUser
  isCurrentUser: boolean
  onToggleAdmin: (userId: string, nextValue: boolean) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function handleToggle(nextValue: boolean) {
    if (saving || (isCurrentUser && !nextValue)) return
    setSaving(true)
    setError(null)
    try {
      await onToggleAdmin(entry.id, nextValue)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el permiso."
      )
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="grid gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium">{entry.name}</span>
            {isCurrentUser && (
              <Badge variant="outline" radius="full">
                Tú
              </Badge>
            )}
            {entry.isPlatformAdmin && (
              <Badge variant="primary-light" radius="full">
                Admin de plataforma
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {entry.email} · {entry.activeMemberships}{" "}
            {entry.activeMemberships === 1 ? "condominio" : "condominios"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium">
          {saving && (
            <LoaderCircle
              aria-hidden="true"
              className="size-3.5 animate-spin"
            />
          )}
          <Switch
            checked={entry.isPlatformAdmin}
            onCheckedChange={(checked) => void handleToggle(checked)}
            disabled={saving || (isCurrentUser && entry.isPlatformAdmin)}
            aria-label={`Permiso de administrador de plataforma para ${entry.email}`}
          />
          Admin de plataforma
        </label>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}
