import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"

type SpaceSetupFeedbackProps = {
  isCreated: boolean
  error: string | null
}

export function SpaceSetupFeedback({
  isCreated,
  error,
}: SpaceSetupFeedbackProps) {
  if (!isCreated && !error) return null

  return (
    <div className="grid gap-3">
      {isCreated && (
        <Alert className="border-warning/30 bg-warning/5">
          <AlertCircle className="text-warning" />
          <AlertDescription>
            El espacio se creó como inactivo. Guarda nuevamente para completar
            el horario e intentar activarlo.
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
