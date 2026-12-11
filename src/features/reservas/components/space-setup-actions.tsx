import { Check, LoaderCircle, Save } from "lucide-react"

import { Button } from "@/components/ui/button"

type SpaceSetupActionsProps = {
  isCreated: boolean
  isSubmitting: boolean
  canSubmit: boolean
  onBack: () => void
}

export function SpaceSetupActions({
  isCreated,
  isSubmitting,
  canSubmit,
  onBack,
}: SpaceSetupActionsProps) {
  const SubmitIcon = isSubmitting ? LoaderCircle : isCreated ? Check : Save

  const submitLabel = isCreated
    ? "Completar configuración"
    : "Crear y activar espacio"

  return (
    <div className="flex shrink-0 justify-end gap-2 border-t bg-background pt-4">
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting || isCreated}
        onClick={onBack}
      >
        Volver
      </Button>

      <Button
        type="submit"
        disabled={isSubmitting || !canSubmit}
        aria-busy={isSubmitting}
      >
        <SubmitIcon
          aria-hidden="true"
          className={isSubmitting ? "animate-spin" : undefined}
        />
        {submitLabel}
      </Button>
    </div>
  )
}
