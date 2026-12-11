import { useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "@tanstack/react-router"
import { AlertCircle, Building2, Eye, EyeOff, LoaderCircle } from "lucide-react"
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

type AuthMode = "sign-in" | "sign-up"

export function AuthPage() {
  const navigate = useNavigate()
  const { data: session, isPending } = authClient.useSession()
  const [mode, setMode] = useState<AuthMode>("sign-in")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isPending && session) {
    return <Navigate to="/" />
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      const result =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({
              name: name.trim(),
              email,
              password,
            })

      if (result.error) throw new Error(result.error.message)
      await authClient.getSession()
      await navigate({ to: "/" })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo completar el acceso. Inténtalo de nuevo."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const isSignUp = mode === "sign-up"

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
              {isSignUp ? "Crear cuenta" : "Iniciar sesión"}
            </CardTitle>
            <CardDescription>
              {isSignUp
                ? "Crea tu cuenta para administrar tu comunidad."
                : "Ingresa con el correo y la contraseña de tu cuenta."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4" onSubmit={submit}>
              {isSignUp && (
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
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Contraseña
                <div className="relative">
                  <Input
                    autoComplete={
                      isSignUp ? "new-password" : "current-password"
                    }
                    className="pr-10"
                    minLength={isSignUp ? 12 : undefined}
                    maxLength={128}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
                {isSignUp && (
                  <span className="text-xs font-normal text-muted-foreground">
                    Usa al menos 12 caracteres.
                  </span>
                )}
              </label>
              {error && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  {error}
                </p>
              )}
              <Button className="w-full" disabled={isSubmitting} type="submit">
                {isSubmitting && (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                )}
                {isSubmitting
                  ? "Procesando…"
                  : isSignUp
                    ? "Crear cuenta"
                    : "Iniciar sesión"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {isSignUp ? "¿Ya tienes cuenta?" : "¿Primera vez en Krommmino?"}{" "}
              <button
                className="font-medium text-foreground underline-offset-4 hover:underline"
                onClick={() => {
                  setError(null)
                  setMode(isSignUp ? "sign-in" : "sign-up")
                }}
                type="button"
              >
                {isSignUp ? "Inicia sesión" : "Crea una cuenta"}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
