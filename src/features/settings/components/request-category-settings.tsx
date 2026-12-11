import { LoaderCircle, Plus } from "lucide-react"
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
import { requestCategoryGroupLabels } from "./request-category-settings-model"
import { RequestCategoryList } from "./request-category-list"
import { useRequestCategorySettingsController } from "./use-request-category-settings-controller"

export function RequestCategorySettings({ active }: { active: boolean }) {
  const {
    activeCondominium,
    activeCondominiumId,
    canManage,
    categories,
    loading,
    saving,
    error,
    name,
    setName,
    group,
    setGroup,
    isInternal,
    setIsInternal,
    submitNewCategory,
    updateCategory,
    setCategoryStatus,
  } = useRequestCategorySettingsController({ active })

  if (!activeCondominiumId) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Selecciona un condominio para administrar sus categorías.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  if (!canManage) {
    return (
      <Frame spacing="sm">
        <FramePanel>
          <p className="text-sm text-muted-foreground">
            Solo propietarios y administradores pueden cambiar las categorías de
            solicitudes.
          </p>
        </FramePanel>
      </Frame>
    )
  }

  return (
    <div className="grid gap-4">
      <Frame spacing="sm">
        <FramePanel>
          <FrameHeader className="p-0">
            <FrameTitle>Nueva categoría</FrameTitle>
            <FrameDescription>
              Define el equipo responsable y si la categoría solo es visible
              para el personal.
            </FrameDescription>
          </FrameHeader>
        </FramePanel>
        <FramePanel>
          <form className="grid gap-4" onSubmit={submitNewCategory}>
            <label className="grid gap-1.5 text-sm font-medium">
              Nombre
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={80}
                required
                placeholder="Ej. Mantenimiento de ascensores"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Equipo responsable
              <Select
                value={group}
                onValueChange={(value) => {
                  if (value) setGroup(value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {() => requestCategoryGroupLabels[group]}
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
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(event) => setIsInternal(event.target.checked)}
                className="size-4 accent-primary"
              />
              Solo visible para personal del condominio
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                Crear categoría
              </Button>
            </div>
          </form>
        </FramePanel>
      </Frame>

      <RequestCategoryList
        condominiumName={activeCondominium?.name ?? "el condominio"}
        categories={categories}
        loading={loading}
        saving={saving}
        error={error}
        onUpdate={updateCategory}
        onToggleStatus={setCategoryStatus}
      />
    </div>
  )
}
