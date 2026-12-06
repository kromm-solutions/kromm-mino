import { useState } from "react"
import { Check, LoaderCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import type { Reservation } from "@/components/reservas/reservas-api"

type Decision = "rejected" | "cancelled" | null

export function ReservationActions({
  reservation,
  canManage,
  onUpdate,
}: {
  reservation: Reservation
  canManage: boolean
  onUpdate: (
    id: string,
    status: "approved" | "rejected" | "cancelled",
    reviewNote?: string
  ) => Promise<void>
}) {
  const [decision, setDecision] = useState<Decision>(null)
  const [reviewNote, setReviewNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isOpen =
    reservation.status === "pending" || reservation.status === "approved"

  async function submit(status: Exclude<Decision, null> | "approved") {
    setError(null)
    setIsSubmitting(true)
    try {
      await onUpdate(
        reservation.id,
        status,
        status === "rejected" ? reviewNote : undefined
      )
      setDecision(null)
      setReviewNote("")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar la reserva."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {canManage && reservation.status === "pending" && (
          <>
            <Button
              onClick={() => void submit("approved")}
              size="sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Check />
              )}
              Aprobar
            </Button>
            <Button
              onClick={() => setDecision("rejected")}
              size="sm"
              variant="outline"
            >
              <X />
              Rechazar
            </Button>
          </>
        )}
        <Button
          onClick={() => setDecision("cancelled")}
          size="sm"
          variant="ghost"
        >
          Cancelar
        </Button>
      </div>
      {error && decision === null && (
        <p role="alert" className="mt-2 max-w-sm text-xs text-destructive">
          {error}
        </p>
      )}
      <Dialog
        open={decision !== null}
        onOpenChange={(open) => !open && setDecision(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decision === "rejected"
                ? "Rechazar reserva"
                : "Cancelar reserva"}
            </DialogTitle>
            <DialogDescription>
              {decision === "rejected"
                ? "Indica el motivo para que quede registrado en la solicitud."
                : "La reserva dejará de ocupar el espacio y no se podrá reactivar."}
            </DialogDescription>
          </DialogHeader>
          {decision === "rejected" && (
            <label className="grid gap-1.5 text-sm font-medium">
              Motivo del rechazo
              <Textarea
                autoFocus
                maxLength={1000}
                minLength={1}
                onChange={(event) => setReviewNote(event.target.value)}
                required
                value={reviewNote}
              />
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button onClick={() => setDecision(null)} variant="outline">
              Volver
            </Button>
            <Button
              disabled={
                isSubmitting || (decision === "rejected" && !reviewNote.trim())
              }
              onClick={() => decision && void submit(decision)}
              variant={
                decision === "rejected" || decision === "cancelled"
                  ? "destructive"
                  : "default"
              }
            >
              {isSubmitting && <LoaderCircle className="animate-spin" />}
              {decision === "rejected"
                ? "Confirmar rechazo"
                : "Confirmar cancelación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
