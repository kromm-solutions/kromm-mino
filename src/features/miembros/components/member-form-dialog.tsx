import { useState, type FormEvent } from "react"
import { LoaderCircle, Mail, Users } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldDescription } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
  ItemActions,
} from "@/components/ui/item"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"

import type {
  CondominiumMember,
  CondominiumSeatSummary,
} from "../services/miembros-api"

// Types

type MemberRole = CondominiumMember["role"]

type MemberInviteInput = {
  email: string
  role: MemberRole
}

type MemberListEntry = {
  id: string
  name: string
  email: string
  avatar?: string | null
  role: MemberRole
}

type MemberRoleOption = {
  value: MemberRole
  label: string
}

// Constants

const MEMBER_ROLES: MemberRoleOption[] = [
  { value: "owner", label: "Propietario" },
  { value: "manager", label: "Administrador" },
  { value: "finance", label: "Finanzas" },
  { value: "security", label: "Seguridad" },
  { value: "resident", label: "Residente" },
]

// Utils

function getMemberInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase()
}

function getMemberRoles(manager: boolean) {
  return MEMBER_ROLES.filter(
    ({ value }) => !manager || !["owner", "manager"].includes(value)
  )
}

// MemberRoleSelect

type MemberRoleSelectProps = {
  value: MemberRole
  onValueChange: (value: MemberRole) => void
  manager: boolean
  disabled?: boolean
  name?: string
}

function MemberRoleSelect({
  value,
  onValueChange,
  manager,
  disabled,
  name,
}: MemberRoleSelectProps) {
  const roles = getMemberRoles(manager)

  const options = roles.some((role) => role.value === value)
    ? roles
    : MEMBER_ROLES.filter(
        (role) =>
          role.value === value ||
          roles.some((option) => option.value === role.value)
      )

  return (
    <Select
      name={name}
      value={value}
      onValueChange={(nextValue) => onValueChange(nextValue as MemberRole)}
      disabled={disabled}
    >
      <SelectTrigger aria-label="Rol del miembro">
        <SelectValue>
          {() =>
            options.find((role) => role.value === value)?.label ??
            "Seleccionar rol"
          }
        </SelectValue>
      </SelectTrigger>

      <SelectContent>
        {options.map((role) => (
          <SelectItem
            key={role.value}
            value={role.value}
            disabled={!roles.some((option) => option.value === role.value)}
          >
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// MemberInviteForm

type MemberInviteFormProps = {
  manager: boolean
  seats?: CondominiumSeatSummary | null
  onSave: (input: MemberInviteInput) => Promise<void>
}

function MemberInviteForm({ manager, seats, onSave }: MemberInviteFormProps) {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<MemberRole>("resident")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const limitReached = Boolean(seats?.isAtLimit)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving || limitReached || !email.trim()) return

    setSaving(true)
    setError(null)

    try {
      await onSave({
        email: email.trim().toLowerCase(),
        role,
      })

      setEmail("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo enviar la invitación."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <Field data-invalid={!!error || limitReached}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <InputGroup className="min-w-0 flex-1">
            <InputGroupAddon>
              <Mail />
            </InputGroupAddon>

            <InputGroupInput
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError(null)
              }}
              placeholder="nombre@correo.com"
              aria-label="Correo electrónico"
              aria-invalid={!!error || limitReached}
              autoComplete="email"
              disabled={saving || limitReached}
              required
            />
          </InputGroup>

          <MemberRoleSelect
            name="role"
            value={role}
            onValueChange={setRole}
            manager={manager}
            disabled={saving || limitReached}
          />

          <Button
            type="submit"
            disabled={saving || limitReached || !email.trim()}
          >
            {saving && <LoaderCircle className="animate-spin" />}
            Invitar
          </Button>
        </div>

        {limitReached ? (
          <FieldError>
            Límite de asientos alcanzado ({seats?.usedSeats}/{seats?.seatLimit}{" "}
            en el plan {seats?.planName}). Revoca una invitación o miembro para
            liberar espacio.
          </FieldError>
        ) : error ? (
          <FieldError>{error}</FieldError>
        ) : (
          <FieldDescription>
            La invitación tendrá una validez de 7 días.
          </FieldDescription>
        )}
      </Field>
    </form>
  )
}

// MemberListItem

type MemberListItemProps = {
  member: MemberListEntry
  manager: boolean
  currentMemberId?: string
  onRoleChange?: (memberId: string, role: MemberRole) => Promise<void>
}

function MemberListItem({
  member,
  manager,
  currentMemberId,
  onRoleChange,
}: MemberListItemProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isCurrentMember = member.id === currentMemberId

  const canEditRole =
    Boolean(onRoleChange) &&
    !isCurrentMember &&
    member.role !== "owner" &&
    !(manager && member.role === "manager")

  async function changeRole(role: MemberRole) {
    if (saving || !canEditRole || !onRoleChange || role === member.role) {
      return
    }

    setSaving(true)
    setError(null)

    try {
      await onRoleChange(member.id, role)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo actualizar el rol."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-1">
      <Item size="sm" className="px-0">
        <ItemMedia>
          <Avatar>
            <AvatarImage src={member.avatar ?? undefined} alt={member.name} />

            <AvatarFallback>{getMemberInitials(member.name)}</AvatarFallback>
          </Avatar>
        </ItemMedia>

        <ItemContent className="min-w-0">
          <ItemTitle className="w-full">
            <span className="truncate">{member.name}</span>

            {isCurrentMember && (
              <span className="shrink-0 font-normal text-muted-foreground">
                · Tú
              </span>
            )}
          </ItemTitle>

          <ItemDescription className="truncate">{member.email}</ItemDescription>
        </ItemContent>

        <ItemActions>
          {saving && (
            <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
          )}

          <MemberRoleSelect
            value={member.role}
            onValueChange={changeRole}
            manager={manager}
            disabled={!canEditRole || saving}
          />
        </ItemActions>
      </Item>

      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}

// MemberList

type MemberListProps = {
  members: MemberListEntry[]
  manager: boolean
  currentMemberId?: string
  onRoleChange?: (memberId: string, role: MemberRole) => Promise<void>
}

function MemberList({
  members,
  manager,
  currentMemberId,
  onRoleChange,
}: MemberListProps) {
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">
        Miembros · {members.length}
      </h3>

      {members.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No hay miembros registrados.
        </p>
      ) : (
        <ScrollArea className="max-h-72">
          <div className="grid gap-1">
            {members.map((member) => (
              <MemberListItem
                key={member.id}
                member={member}
                manager={manager}
                currentMemberId={currentMemberId}
                onRoleChange={onRoleChange}
              />
            ))}
          </div>
        </ScrollArea>
      )}
    </section>
  )
}

// MemberFormDialog

type MemberFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  manager: boolean
  members?: MemberListEntry[]
  seats?: CondominiumSeatSummary | null
  currentMemberId?: string
  onSave: (input: MemberInviteInput) => Promise<void>
  onRoleChange?: (memberId: string, role: MemberRole) => Promise<void>
}

export function MemberFormDialog({
  open,
  onOpenChange,
  manager,
  members = [],
  seats,
  currentMemberId,
  onSave,
  onRoleChange,
}: MemberFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 overflow-hidden bg-muted/40 p-0 sm:max-w-xl"
        aria-describedby={undefined}
      >
        <DialogHeader className="px-4 py-3">
          <DialogTitle className="text-sm font-medium">
            Invitar miembros
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 rounded-xl border bg-background p-4">
          <MemberInviteForm manager={manager} seats={seats} onSave={onSave} />

          <Separator />

          <MemberList
            members={members}
            manager={manager}
            currentMemberId={currentMemberId}
            onRoleChange={onRoleChange}
          />
        </div>

        <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
          <Users className="size-4" />

          <span>
            {members.length} miembros del condominio
            {seats
              ? seats.seatLimit === null
                ? ` · ${seats.usedSeats} asientos (Plan ${seats.planName}, ilimitado)`
                : ` · ${seats.usedSeats}/${seats.seatLimit} asientos (${seats.planName})`
              : ""}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
