import { useEffect, useState, type FormEvent } from "react"
import { useNavigate } from "@tanstack/react-router"
import { AlertCircle, Building2, LoaderCircle, MailCheck } from "lucide-react"
import { authClient } from "@/services/auth-client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type PublicInvitation = {
  id: string
  condominiumId: string
  condominiumName: string
  email: string
  role: "owner" | "manager" | "finance" | "security" | "resident"
  status: "pending" | "delivery_uncertain"
  expiresAt: string
}

type InvitationUser = {
  email: string
  name: string
}

type AuthMode = "sign-in" | "sign-up"

const roleLabels: Record<PublicInvitation["role"], string> = {
  owner: "Propietario",
  manager: "Administrador",
  finance: "Finanzas",
  security: "Seguridad",
  resident: "Residente",
}

async function requestJson<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const payload = (await response.json()) as { data?: T; error?: string }
  if (!response.ok || payload.data === undefined) {
    throw new Error(payload.error ?? "No se pudo completar la operación.")
  }
  return payload.data
}

async function currentInvitationUser(): Promise<InvitationUser | null> {
  const result = await authClient.getSession()
  const user = result.data?.user
  return user ? { email: user.email, name: user.name } : null
}

export function InvitationAcceptPage() {
  const navigate = useNavigate()
  const [token, setToken] = useState<string | null>(null)
  const [invitation, setInvitation] = useState<PublicInvitation | null>(null)
  const [user, setUser] = useState<InvitationUser | null>(null)
  const [mode, setMode] = useState<AuthMode>("sign-up")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const receivedToken = window.location.hash.slice(1)
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}`
    )
    if (!receivedToken) {
      setError("El enlace no contiene una invitación válida.")
      setLoading(false)
      return
    }
    setToken(receivedToken)

    void Promise.all([
      requestJson<PublicInvitation>("/api/invitations/lookup", {
        token: receivedToken,
      }),
      currentInvitationUser(),
    ])
      .then(([nextInvitation, currentUser]) => {
        setInvitation(nextInvitation)
        setUser(currentUser)
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudo consultar la invitación."
        )
      })
      .finally(() => setLoading(false))
  }, [])

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!invitation) return
    setSubmitting(true)
    setError(null)
    try {
      const result =
        mode === "sign-in"
          ? await authClient.signIn.email({
              email: invitation.email,
              password,
            })
          : await authClient.signUp.email({
              name: name.trim(),
              email: invitation.email,
              password,
            })

      if (result.error) throw new Error(result.error.message)
      const currentUser = await currentInvitationUser()
      if (!currentUser) throw new Error("No se pudo iniciar la sesión.")
      setUser(currentUser)
      setPassword("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo completar el acceso. Inténtalo de nuevo."
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function acceptInvitation() {
    if (!token) return
    setSubmitting(true)
    setError(null)
    try {
      await requestJson<{ condominiumId: string }>("/api/invitations/accept", {
        token,
      })
      await authClient.getSession()
      await navigate({ to: "/" })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo aceptar la invitación."
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function signOut() {
    await authClient.signOut()
    setUser(null)
    setError(null)
  }

  const emailMatches =
    user?.email.trim().toLowerCase() === invitation?.email.toLowerCase()

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 font-heading text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 aria-hidden="true" className="size-5" />
          </span>
          Krommmino
        </div>
        <Card>
          <CardHeader>
            <CardTitle>
              {loading
                ? "Revisando invitación"
                : invitation
                  ? `Invitación a ${invitation.condominiumName}`
                  : "Invitación no disponible"}
            </CardTitle>
            <CardDescription>
              {loading
                ? "Comprobando el enlace y su vigencia."
                : invitation
                  ? `Te asignaron el rol ${roleLabels[invitation.role]} para ${invitation.email}. Vence el ${new Date(invitation.expiresAt).toLocaleDateString("es-CR")}.`
                  : "El enlace puede haber vencido, haber sido revocado o no ser válido."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {loading && (
              <p
                className="flex items-center gap-2 text-sm text-muted-foreground"
                role="status"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Cargando invitación…
              </p>
            )}
            {!loading && invitation && !user && (
              <form className="grid gap-4" onSubmit={authenticate}>
                {mode === "sign-up" && (
                  <label className="grid gap-1.5 text-sm font-medium">
                    Nombre
                    <Input
                      autoComplete="name"
                      maxLength={120}
                      onChange={(event) => setName(event.target.value)}
                      required
                      value={name}
                    />
                  </label>
                )}
                <label className="grid gap-1.5 text-sm font-medium">
                  Correo electrónico
                  <Input
                    autoComplete="email"
                    readOnly
                    value={invitation.email}
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Contraseña
                  <Input
                    autoComplete={
                      mode === "sign-up" ? "new-password" : "current-password"
                    }
                    minLength={mode === "sign-up" ? 12 : undefined}
                    maxLength={128}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type="password"
                    value={password}
                  />
                  {mode === "sign-up" && (
                    <span className="text-xs font-normal text-muted-foreground">
                      Usa al menos 12 caracteres.
                    </span>
                  )}
                </label>
                {error && <InvitationError message={error} />}
                <Button className="w-full" disabled={submitting} type="submit">
                  {submitting && (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  )}
                  {mode === "sign-up"
                    ? "Crear cuenta y continuar"
                    : "Iniciar sesión"}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  {mode === "sign-up"
                    ? "¿Ya tienes cuenta?"
                    : "¿Primera vez en Krommmino?"}{" "}
                  <button
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                    onClick={() => {
                      setError(null)
                      setMode(mode === "sign-up" ? "sign-in" : "sign-up")
                    }}
                    type="button"
                  >
                    {mode === "sign-up" ? "Inicia sesión" : "Crea una cuenta"}
                  </button>
                </p>
              </form>
            )}
            {!loading && invitation && user && emailMatches && (
              <>
                <p className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
                  <MailCheck aria-hidden="true" className="size-4 shrink-0" />
                  Sesión iniciada como {user.email}.
                </p>
                {error && <InvitationError message={error} />}
                <Button
                  className="w-full"
                  disabled={submitting}
                  onClick={() => void acceptInvitation()}
                >
                  {submitting && (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  )}
                  Aceptar invitación
                </Button>
              </>
            )}
            {!loading && invitation && user && !emailMatches && (
              <>
                <InvitationError
                  message={`La sesión activa pertenece a ${user.email}. Inicia sesión con ${invitation.email} para aceptar esta invitación.`}
                />
                <Button onClick={() => void signOut()} variant="outline">
                  Cerrar sesión
                </Button>
              </>
            )}
            {!loading && !invitation && error && (
              <InvitationError message={error} />
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function InvitationError({ message }: { message: string }) {
  return (
    <p
      className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      role="alert"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  )
}
