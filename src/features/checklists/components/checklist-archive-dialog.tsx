import { LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Checklist } from "../services/checklists-api"

export function ChecklistArchiveDialog({
  open,
  onOpenChange,
  checklist,
  busy,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  checklist: Checklist | null
  busy: boolean
  onConfirm: () => void
}) {
  const activeName = checklist?.versions.find(
    (version) => version.status === "active"
  )?.name
  const checklistName = activeName ?? checklist?.versions[0]?.name

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archivar checklist</DialogTitle>
          <DialogDescription>
            {checklistName &&
              `“${checklistName}” dejará de aparecer en las listas disponibles. Las rondas anteriores seguirán en el historial.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={!checklist || busy}
            onClick={onConfirm}
          >
            {busy && <LoaderCircle className="animate-spin" />}
            Archivar checklist
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
