import type { FormEvent } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CommitteeOwner } from "../services/comites-api"

export function CommitteeOwnerForm({
  availableOwners,
  ownerId,
  onOwnerChange,
  validUntil,
  onValidUntilChange,
  saving,
  onSubmit,
}: {
  availableOwners: CommitteeOwner[]
  ownerId: string
  onOwnerChange: (ownerId: string) => void
  validUntil: string
  onValidUntilChange: (date: string) => void
  saving: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <Frame spacing="sm">
      <FramePanel>
        <form
          onSubmit={onSubmit}
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end"
        >
          <label className="grid gap-1.5 text-sm font-medium">
            Agregar propietario
            <Select
              value={ownerId || null}
              onValueChange={(value) => onOwnerChange(String(value ?? ""))}
              required
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una asignación vigente">
                  {(value: string | null) => {
                    if (!value) return "Selecciona una asignación vigente"
                    const owner = availableOwners.find(
                      (entry) => entry.id === value
                    )
                    return owner
                      ? `${owner.name} · ${owner.building} · ${owner.number}`
                      : value
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availableOwners.map((owner) => (
                  <SelectItem key={owner.id} value={owner.id}>
                    {owner.name} · {owner.building} · {owner.number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Válido hasta
            <Input
              type="date"
              value={validUntil}
              onChange={(event) => onValidUntilChange(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={saving || !ownerId}>
            <Plus aria-hidden="true" />
            Agregar
          </Button>
        </form>
        {availableOwners.length === 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            No hay propietarios elegibles para agregar en este momento.
          </p>
        )}
      </FramePanel>
    </Frame>
  )
}
