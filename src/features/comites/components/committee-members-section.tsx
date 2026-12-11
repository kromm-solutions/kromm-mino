import { Building2, LoaderCircle, Trash2 } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import type { CommitteeMember } from "../services/comites-api"
import { isCurrentCommitteeMember } from "../types/committee-management-model"

export function CommitteeMembersSection({
  members,
  activeCount,
  loading,
  saving,
  canRemove,
  onRemove,
}: {
  members: CommitteeMember[]
  activeCount: number
  loading: boolean
  saving: boolean
  canRemove: boolean
  onRemove: (member: CommitteeMember) => void
}) {
  return (
    <section className="grid gap-3" aria-label="Miembros del comité">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Propietarios y periodos</h3>
        <p className="text-xs text-muted-foreground">{activeCount} vigentes</p>
      </div>
      {loading ? (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Cargando miembros…
        </p>
      ) : members.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Este comité aún no tiene propietarios registrados.
        </p>
      ) : (
        <div className="divide-y rounded-xl border">
          {members.map((member) => {
            const current = isCurrentCommitteeMember(member)
            return (
              <div
                key={member.id}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                <IconTile variant="soft" size="sm" aria-hidden="true">
                  <Building2 />
                </IconTile>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email} · {member.unitBuilding} · {member.unitNumber}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Desde{" "}
                    {new Date(member.validFrom).toLocaleDateString("es-CR")}
                    {member.validUntil
                      ? ` · Hasta ${new Date(member.validUntil).toLocaleDateString("es-CR")}`
                      : ""}
                  </p>
                </div>
                <Badge
                  variant={current ? "success-light" : "secondary"}
                  radius="full"
                >
                  {current
                    ? "Vigente"
                    : member.revokedAt
                      ? "Retirado"
                      : "Finalizado"}
                </Badge>
                {current && canRemove && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Quitar a ${member.name}`}
                    disabled={saving}
                    onClick={() => onRemove(member)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
