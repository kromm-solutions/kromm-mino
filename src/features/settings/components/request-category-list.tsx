import type { FormEvent } from "react"
import { Archive, LoaderCircle, RotateCcw, Save } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { RequestCategory } from "@/features/solicitudes/services/solicitudes-api"
import { requestCategoryGroupLabels } from "./request-category-settings-model"

export function RequestCategoryList({
  condominiumName,
  categories,
  loading,
  saving,
  error,
  onUpdate,
  onToggleStatus,
}: {
  condominiumName: string
  categories: RequestCategory[]
  loading: boolean
  saving: boolean
  error: string | null
  onUpdate: (
    event: FormEvent<HTMLFormElement>,
    category: RequestCategory
  ) => void
  onToggleStatus: (category: RequestCategory) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <FrameHeader className="p-0">
          <FrameTitle>Categorías del condominio</FrameTitle>
          <FrameDescription>
            {categories.length} categorías en {condominiumName}. Archivar una
            categoría conserva las solicitudes existentes.
          </FrameDescription>
        </FrameHeader>
      </FramePanel>
      <FramePanel className="p-0">
        {error && (
          <p
            role="alert"
            className="border-b px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {loading ? (
          <p
            role="status"
            className="flex items-center gap-2 p-4 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Cargando categorías…
          </p>
        ) : categories.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Aún no hay categorías configuradas.
          </p>
        ) : (
          <div className="divide-y">
            {categories.map((category) => (
              <article key={category.id} className="grid gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{category.name}</p>
                  <Badge
                    variant={
                      category.status === "active"
                        ? "success-light"
                        : "secondary"
                    }
                    radius="full"
                  >
                    {category.status === "active" ? "Activa" : "Archivada"}
                  </Badge>
                </div>
                <form
                  className="grid gap-3 sm:grid-cols-2"
                  onSubmit={(event) => onUpdate(event, category)}
                >
                  <label className="grid gap-1.5 text-sm font-medium">
                    Nombre
                    <Input
                      name="name"
                      defaultValue={category.name}
                      minLength={2}
                      maxLength={80}
                      required
                      disabled={saving}
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Equipo responsable
                    <Select
                      name="group"
                      defaultValue={category.group}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>
                          {(value) =>
                            requestCategoryGroupLabels[
                              value as keyof typeof requestCategoryGroupLabels
                            ]
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(requestCategoryGroupLabels).map(
                          ([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </label>
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      name="isInternal"
                      defaultChecked={category.isInternal}
                      disabled={saving}
                      className="size-4 accent-primary"
                    />
                    Solo visible para personal del condominio
                  </label>
                  <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => onToggleStatus(category)}
                    >
                      {category.status === "active" ? (
                        <Archive aria-hidden="true" />
                      ) : (
                        <RotateCcw aria-hidden="true" />
                      )}
                      {category.status === "active" ? "Archivar" : "Reactivar"}
                    </Button>
                    <Button type="submit" size="sm" disabled={saving}>
                      {saving ? (
                        <LoaderCircle
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <Save aria-hidden="true" />
                      )}
                      Guardar cambios
                    </Button>
                  </div>
                </form>
              </article>
            ))}
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
