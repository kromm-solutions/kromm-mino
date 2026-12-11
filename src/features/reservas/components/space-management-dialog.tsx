import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ReservableSpace } from "../services/reservas-api"
import { ReservableSpacesSection } from "./reservable-spaces-section"
import { ReservableSpaceSetupForm } from "./reservable-space-setup-form"
import { useSpaceManagementController } from "../hooks/use-space-management-controller"

export function SpaceManagementDialog({
  open,
  onOpenChange,
  condominiumId,
  spaces,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  condominiumId: string
  spaces: ReservableSpace[]
  onSaved: () => Promise<void>
}) {
  const controller = useSpaceManagementController({
    onOpenChange,
    condominiumId,
    onSaved,
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && controller.isSubmitting) return
        onOpenChange(nextOpen)
        if (!nextOpen && !controller.createdSpaceId) controller.resetForm()
      }}
    >
      <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>
            {controller.creating ? "Configurar espacio" : "Espacios comunes"}
          </DialogTitle>
          <DialogDescription>
            {controller.creating
              ? "Define las reglas, el horario y las condiciones antes de abrir el espacio a reservas."
              : "Revisa qué espacios están disponibles para reservar y administra su acceso."}
          </DialogDescription>
        </DialogHeader>

        {!controller.creating ? (
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <ReservableSpacesSection
              spaces={spaces}
              error={controller.error}
              togglingSpaceId={controller.togglingSpaceId}
              onToggle={(space) => void controller.toggleSpace(space)}
              onCreate={() => controller.setCreating(true)}
            />
          </div>
        ) : (
          <ReservableSpaceSetupForm
            name={controller.name}
            onNameChange={controller.setName}
            description={controller.description}
            onDescriptionChange={controller.setDescription}
            policy={controller.policy}
            onPolicyChange={controller.updatePolicy}
            days={controller.days}
            onDayChange={controller.updateDay}
            createdSpaceId={controller.createdSpaceId}
            isSubmitting={controller.isSubmitting}
            error={controller.error}
            onSubmit={controller.submit}
            onBack={() => {
              if (controller.createdSpaceId) return
              controller.setCreating(false)
              controller.setError(null)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
