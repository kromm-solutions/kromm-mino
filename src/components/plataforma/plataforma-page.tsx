import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react"
import {
  AlertTriangle,
  Building2,
  CircleAlert,
  LoaderCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react"
import { authClient } from "@/api/auth-client"
import { SeatUsageBar } from "@/components/app-shell/seat-usage-bar"
import { SearchInput } from "@/components/input-search"
import { PageEmpty } from "@/components/app-shell/page-empty"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/app-shell/page-header"
import { PageLayout } from "@/components/app-shell/page-layout"
import { PageLoading } from "@/components/app-shell/page-loading"
import { PageNotice } from "@/components/app-shell/page-notice"
import { Badge } from "@/components/reui/badge"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  createPlatformPlan,
  getPlatformAccess,
  getPlatformOverview,
  updateCondominiumPlan,
  updatePlatformPlan,
  updateUserPlatformAdmin,
  type PlatformCondominium,
  type PlatformOverview,
  type PlatformPlan,
  type PlatformUser,
} from "./plataforma-api"

function CondominiumPlanRow({
  condominium,
  plans,
  onSave,
}: {
  condominium: PlatformCondominium
  plans: PlatformPlan[]
  onSave: (
    condominiumId: string,
    input: { planId: string | null; seatLimitOverride: number | null }
  ) => Promise<void>
}) {
  const [planId, setPlanId] = useState<string>(condominium.planId ?? "__none__")
  const [overrideText, setOverrideText] = useState(
    condominium.seatLimitOverride !== null
      ? String(condominium.seatLimitOverride)
      : ""
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setPlanId(condominium.planId ?? "__none__")
    setOverrideText(
      condominium.seatLimitOverride !== null
        ? String(condominium.seatLimitOverride)
        : ""
    )
  }, [condominium.planId, condominium.seatLimitOverride])

  const parsedOverride =
    overrideText.trim() === "" ? null : Number.parseInt(overrideText, 10)
  const overrideValid =
    parsedOverride === null ||
    (Number.isInteger(parsedOverride) && parsedOverride >= 1)

  const selectedPlanId = planId === "__none__" ? null : planId
  const dirty =
    selectedPlanId !== condominium.planId ||
    parsedOverride !== condominium.seatLimitOverride

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!overrideValid || saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave(condominium.id, {
        planId: selectedPlanId,
        seatLimitOverride: parsedOverride,
      })
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el plan."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <IconTile variant="soft" size="sm" aria-hidden="true">
            <Building2 />
          </IconTile>
          <div className="grid gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{condominium.name}</span>
              <Badge variant="secondary" radius="full">
                {condominium.planName}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {condominium.owners.length > 0
                ? `Propietario: ${condominium.owners.map((o) => o.email).join(", ")}`
                : "Sin propietario activo"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              condominium.seatLimit !== null &&
              condominium.usedSeats >= condominium.seatLimit
                ? "warning-light"
                : "outline"
            }
            radius="full"
          >
            {condominium.usedSeats} / {condominium.seatLimit ?? "∞"} asientos
          </Badge>
        </div>
      </div>

      <SeatUsageBar
        usedSeats={condominium.usedSeats}
        seatLimit={condominium.seatLimit}
        activeMembers={condominium.activeMembers}
        activeInvitations={condominium.activeInvitations}
      />

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
        <Field>
          <FieldLabel>Plan contratado</FieldLabel>
          <Select
            value={planId}
            onValueChange={(value) => setPlanId(String(value))}
            disabled={saving}
          >
            <SelectTrigger aria-label={`Plan de ${condominium.name}`}>
              <SelectValue placeholder="Seleccionar plan">
                {(value) => {
                  if (value === "__none__") return "Sin plan asignado"
                  const found = plans.find((plan) => plan.id === value)
                  return found
                    ? `${found.name} (${found.maxSeats ?? "∞"} asientos)`
                    : "Seleccionar plan"
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {plans.map((plan) => (
                <SelectItem key={plan.id} value={plan.id}>
                  {plan.name} ({plan.maxSeats ?? "∞"} asientos)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field data-invalid={!overrideValid}>
          <FieldLabel htmlFor={`override-${condominium.id}`}>
            Tope manual (opcional)
          </FieldLabel>
          <Input
            id={`override-${condominium.id}`}
            type="number"
            min={1}
            max={100000}
            value={overrideText}
            onChange={(event) => setOverrideText(event.target.value)}
            placeholder="Usar límite del plan"
            disabled={saving}
          />
        </Field>

        <Button type="submit" disabled={saving || !dirty || !overrideValid}>
          {saving && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          Guardar
        </Button>
      </div>

      {!overrideValid && (
        <FieldError>
          El tope manual debe ser un entero mayor o igual a 1.
        </FieldError>
      )}
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}

function PlanEditorRow({
  plan,
  onSave,
}: {
  plan: PlatformPlan
  onSave: (
    planId: string,
    input: {
      name: string
      maxSeats: number | null
      isDefault: boolean
      isActive: boolean
    }
  ) => Promise<void>
}) {
  const [name, setName] = useState(plan.name)
  const [unlimited, setUnlimited] = useState(plan.maxSeats === null)
  const [seatsText, setSeatsText] = useState(
    plan.maxSeats !== null ? String(plan.maxSeats) : "25"
  )
  const [isDefault, setIsDefault] = useState(plan.isDefault)
  const [isActive, setIsActive] = useState(plan.isActive)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(plan.name)
    setUnlimited(plan.maxSeats === null)
    setSeatsText(plan.maxSeats !== null ? String(plan.maxSeats) : "25")
    setIsDefault(plan.isDefault)
    setIsActive(plan.isActive)
  }, [plan])

  const parsedSeats = unlimited ? null : Number.parseInt(seatsText, 10)
  const seatsValid =
    parsedSeats === null || (Number.isInteger(parsedSeats) && parsedSeats >= 1)
  const dirty =
    name.trim() !== plan.name ||
    parsedSeats !== plan.maxSeats ||
    isDefault !== plan.isDefault ||
    isActive !== plan.isActive

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!seatsValid || !name.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave(plan.id, {
        name: name.trim(),
        maxSeats: parsedSeats,
        isDefault,
        isActive,
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el plan."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{plan.name}</span>
          <Badge variant="outline" radius="full">
            {plan.code}
          </Badge>
          {plan.isDefault && (
            <Badge variant="primary-light" radius="full">
              Por defecto
            </Badge>
          )}
          {!plan.isActive && (
            <Badge variant="secondary" radius="full">
              Inactivo
            </Badge>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          {plan.maxSeats === null
            ? "Asientos ilimitados"
            : `${plan.maxSeats} asientos`}
        </span>
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_10rem_auto_auto_auto]">
        <Field>
          <FieldLabel htmlFor={`plan-name-${plan.id}`}>Nombre</FieldLabel>
          <Input
            id={`plan-name-${plan.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
            required
          />
        </Field>

        <Field data-invalid={!seatsValid}>
          <FieldLabel htmlFor={`plan-seats-${plan.id}`}>Asientos</FieldLabel>
          <Input
            id={`plan-seats-${plan.id}`}
            type="number"
            min={1}
            max={100000}
            value={seatsText}
            onChange={(event) => setSeatsText(event.target.value)}
            disabled={saving || unlimited}
          />
        </Field>

        <label className="flex h-9 items-center gap-2 text-xs font-medium">
          <Switch
            checked={unlimited}
            onCheckedChange={setUnlimited}
            disabled={saving}
          />
          Ilimitado
        </label>

        <label className="flex h-9 items-center gap-2 text-xs font-medium">
          <Switch
            checked={isDefault}
            onCheckedChange={setIsDefault}
            disabled={saving}
          />
          Por defecto
        </label>

        <Button
          type="submit"
          disabled={saving || !dirty || !seatsValid || !name.trim()}
        >
          {saving && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          Guardar
        </Button>
      </div>

      {!seatsValid && (
        <FieldError>
          La cantidad de asientos debe ser mayor o igual a 1.
        </FieldError>
      )}
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}

function CreatePlanDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (input: {
    code: string
    name: string
    description: string
    maxSeats: number | null
    isDefault: boolean
    isActive: boolean
  }) => Promise<void>
}) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [unlimited, setUnlimited] = useState(false)
  const [maxSeatsText, setMaxSeatsText] = useState("15")
  const [isDefault, setIsDefault] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const maxSeats = unlimited ? null : Number.parseInt(maxSeatsText, 10)
    if (maxSeats !== null && (!Number.isInteger(maxSeats) || maxSeats < 1)) {
      setError("Indica un número válido de asientos.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onCreate({
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim(),
        maxSeats,
        isDefault,
        isActive: true,
      })
      setCode("")
      setName("")
      setDescription("")
      setUnlimited(false)
      setMaxSeatsText("15")
      setIsDefault(false)
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo crear el plan."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo plan</DialogTitle>
          <DialogDescription>
            Define el código y el límite de asientos (miembros activos +
            invitaciones activas).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <Field>
            <FieldLabel htmlFor="new-plan-code">Código</FieldLabel>
            <Input
              id="new-plan-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="ej. business"
              disabled={saving}
              required
            />
            <FieldDescription>
              Minúsculas, números, guiones o guiones bajos.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="new-plan-name">Nombre</FieldLabel>
            <Input
              id="new-plan-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="ej. Business"
              disabled={saving}
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="new-plan-desc">Descripción</FieldLabel>
            <Input
              id="new-plan-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Opcional"
              disabled={saving}
            />
          </Field>

          <div className="flex flex-wrap items-end gap-4">
            <Field className="min-w-32 flex-1">
              <FieldLabel htmlFor="new-plan-seats">Asientos máximos</FieldLabel>
              <Input
                id="new-plan-seats"
                type="number"
                min={1}
                max={100000}
                value={maxSeatsText}
                onChange={(event) => setMaxSeatsText(event.target.value)}
                disabled={saving || unlimited}
              />
            </Field>

            <label className="flex h-9 items-center gap-2 text-sm">
              <Switch
                checked={unlimited}
                onCheckedChange={setUnlimited}
                disabled={saving}
              />
              Ilimitado
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={isDefault}
              onCheckedChange={setIsDefault}
              disabled={saving}
            />
            Asignar como plan por defecto para nuevos condominios
          </label>

          {error && <FieldError>{error}</FieldError>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !code.trim() || !name.trim()}
            >
              {saving && (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              )}
              Crear plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PlatformSummary({ overview }: { overview: PlatformOverview }) {
  const totalUsedSeats = overview.condominiums.reduce(
    (sum, condo) => sum + condo.usedSeats,
    0
  )
  const atLimitCount = overview.condominiums.filter(
    (condo) => condo.seatLimit !== null && condo.usedSeats >= condo.seatLimit
  ).length
  const adminCount = overview.users.filter(
    (entry) => entry.isPlatformAdmin
  ).length

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <Building2 />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Condominios
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {overview.condominiums.length}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <Users />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Cuentas registradas
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {overview.users.length}
            </span>
            <span className="text-xs text-muted-foreground">
              {adminCount}{" "}
              {adminCount === 1
                ? "admin de plataforma"
                : "admins de plataforma"}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile size="sm" aria-hidden="true">
            <UserCheck />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Asientos ocupados
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {totalUsedSeats}
            </span>
          </div>
        </FramePanel>
      </Frame>

      <Frame spacing="sm">
        <FramePanel className="flex items-start gap-3">
          <IconTile
            size="sm"
            variant={atLimitCount > 0 ? "soft" : "outline"}
            className={
              atLimitCount > 0
                ? "text-amber-600 dark:text-amber-400"
                : undefined
            }
            aria-hidden="true"
          >
            <AlertTriangle />
          </IconTile>
          <div className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              En el límite
            </span>
            <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {atLimitCount}
            </span>
          </div>
        </FramePanel>
      </Frame>
    </div>
  )
}

function PlatformUserRow({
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

export function PlataformaPage() {
  const { data: session } = authClient.useSession()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [overview, setOverview] = useState<PlatformOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [condoQuery, setCondoQuery] = useState("")
  const [userQuery, setUserQuery] = useState("")

  const filteredCondominiums = useMemo(() => {
    if (!overview) return []
    const q = condoQuery.trim().toLocaleLowerCase("es")
    if (!q) return overview.condominiums
    return overview.condominiums.filter((condo) =>
      [condo.name, condo.planName, ...condo.owners.map((o) => o.email)]
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(q)
    )
  }, [overview, condoQuery])

  const filteredUsers = useMemo(() => {
    if (!overview) return []
    const q = userQuery.trim().toLocaleLowerCase("es")
    if (!q) return overview.users
    return overview.users.filter((entry) =>
      `${entry.name} ${entry.email}`.toLocaleLowerCase("es").includes(q)
    )
  }, [overview, userQuery])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const access = await getPlatformAccess()
      setAuthorized(access.isPlatformAdmin)
      if (!access.isPlatformAdmin) {
        setOverview(null)
        return
      }
      const next = await getPlatformOverview()
      setOverview(next)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo cargar la administración de plataforma."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function handleCondominiumSave(
    condominiumId: string,
    input: { planId: string | null; seatLimitOverride: number | null }
  ) {
    setNotice(null)
    await updateCondominiumPlan(condominiumId, input)
    setNotice("Plan y límite de asientos actualizados.")
    await refresh()
  }

  async function handlePlanSave(
    planId: string,
    input: {
      name: string
      maxSeats: number | null
      isDefault: boolean
      isActive: boolean
    }
  ) {
    setNotice(null)
    await updatePlatformPlan(planId, input)
    setNotice("Plan actualizado correctamente.")
    await refresh()
  }

  async function handlePlanCreate(input: {
    code: string
    name: string
    description: string
    maxSeats: number | null
    isDefault: boolean
    isActive: boolean
  }) {
    setNotice(null)
    await createPlatformPlan(input)
    setNotice("Plan creado correctamente.")
    await refresh()
  }

  async function handleToggleUserAdmin(userId: string, nextValue: boolean) {
    setNotice(null)
    await updateUserPlatformAdmin(userId, nextValue)
    setNotice(
      nextValue
        ? "Permiso de administrador de plataforma otorgado."
        : "Permiso de administrador de plataforma revocado."
    )
    await refresh()
  }

  if (loading && overview === null && authorized === null) {
    return (
      <PageLayout>
        <PageLoading>Verificando permisos de plataforma…</PageLoading>
      </PageLayout>
    )
  }

  if (authorized === false) {
    return (
      <PageLayout>
        <PageEmpty>
          <EmptyHeader className="items-start">
            <IconTile size="lg" aria-hidden="true">
              <ShieldCheck />
            </IconTile>
            <EmptyTitle>Acceso restringido</EmptyTitle>
            <EmptyDescription>
              Esta sección es exclusiva del dueño del software para administrar
              planes y topes de asientos por condominio.
            </EmptyDescription>
          </EmptyHeader>
        </PageEmpty>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderTitle>Planes y asientos</PageHeaderTitle>
          <PageHeaderDescription>
            Controla el plan contratado y el máximo de miembros e invitaciones
            activas permitidas por condominio.
          </PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw
              aria-hidden="true"
              className={loading ? "animate-spin" : undefined}
            />
            Actualizar
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden="true" />
            Nuevo plan
          </Button>
        </PageHeaderActions>
      </PageHeader>

      {notice && <PageNotice>{notice}</PageNotice>}

      {error && (
        <div
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </div>
      )}

      {overview && (
        <>
          <PlatformSummary overview={overview} />
          <Tabs defaultValue="condominiums" className="grid gap-4">
            <TabsList className="w-fit">
              <TabsTrigger value="condominiums">
                Condominios ({overview.condominiums.length})
              </TabsTrigger>
              <TabsTrigger value="plans">
                Planes ({overview.plans.length})
              </TabsTrigger>
              <TabsTrigger value="users">
                Usuarios ({overview.users.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="condominiums" className="m-0">
              <Frame spacing="sm" stacked>
                <FramePanel className="grid gap-3">
                  <FrameHeader className="p-0">
                    <FrameTitle>Límites por condominio</FrameTitle>
                    <FrameDescription>
                      Asigna un plan o fija un tope manual para sobrescribir la
                      cuota de asientos de un condominio específico.
                    </FrameDescription>
                  </FrameHeader>
                  <SearchInput
                    search={condoQuery}
                    onSearch={setCondoQuery}
                    placeholder="Buscar por condominio, plan o propietario"
                    aria-label="Buscar condominios"
                  />
                </FramePanel>
                <FramePanel className="divide-y p-0">
                  {filteredCondominiums.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      {condoQuery
                        ? "No hay condominios que coincidan con la búsqueda."
                        : "Aún no hay condominios registrados."}
                    </p>
                  ) : (
                    filteredCondominiums.map((condominium) => (
                      <CondominiumPlanRow
                        key={condominium.id}
                        condominium={condominium}
                        plans={overview.plans}
                        onSave={handleCondominiumSave}
                      />
                    ))
                  )}
                </FramePanel>
              </Frame>
            </TabsContent>

            <TabsContent value="plans" className="m-0">
              <Frame spacing="sm" stacked>
                <FramePanel>
                  <FrameHeader className="p-0">
                    <FrameTitle>Catálogo de planes</FrameTitle>
                    <FrameDescription>
                      Cada plan define el máximo de asientos (miembros activos +
                      invitaciones activas) o permite asientos ilimitados.
                    </FrameDescription>
                  </FrameHeader>
                </FramePanel>
                <FramePanel className="divide-y p-0">
                  {overview.plans.map((plan) => (
                    <PlanEditorRow
                      key={plan.id}
                      plan={plan}
                      onSave={handlePlanSave}
                    />
                  ))}
                </FramePanel>
              </Frame>
            </TabsContent>

            <TabsContent value="users" className="m-0">
              <Frame spacing="sm" stacked>
                <FramePanel className="grid gap-3">
                  <FrameHeader className="p-0">
                    <FrameTitle>
                      Cuentas y administradores de plataforma
                    </FrameTitle>
                    <FrameDescription>
                      Gestiona quién tiene acceso al panel global de planes y
                      topes de asientos.
                    </FrameDescription>
                  </FrameHeader>
                  <SearchInput
                    search={userQuery}
                    onSearch={setUserQuery}
                    placeholder="Buscar usuario por nombre o correo"
                    aria-label="Buscar usuarios"
                  />
                </FramePanel>
                <FramePanel className="divide-y p-0">
                  {filteredUsers.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      No hay usuarios que coincidan con la búsqueda.
                    </p>
                  ) : (
                    filteredUsers.map((entry) => (
                      <PlatformUserRow
                        key={entry.id}
                        entry={entry}
                        isCurrentUser={entry.id === session?.user.id}
                        onToggleAdmin={handleToggleUserAdmin}
                      />
                    ))
                  )}
                </FramePanel>
              </Frame>
            </TabsContent>
          </Tabs>
        </>
      )}

      <CreatePlanDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={handlePlanCreate}
      />
    </PageLayout>
  )
}
