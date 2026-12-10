import { Archive, LoaderCircle } from "lucide-react"
import type { Announcement } from "../services/comunicados-api"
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

export function AnnouncementArchiveDialog({
  announcement,
  pending,
  onOpenChange,
  onConfirm,
}: {
  announcement: Announcement | null
  pending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={announcement !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archivar comunicado</DialogTitle>
          <DialogDescription>
            El aviso dejará de aparecer a la comunidad. El registro y su
            historial se conservarán.
          </DialogDescription>
        </DialogHeader>
        {announcement && (
          <div className="rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <IconTile size="sm" variant="soft">
                <Archive aria-hidden="true" />
              </IconTile>
              <span className="line-clamp-2">{announcement.title}</span>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            disabled={pending}
            onClick={() => onOpenChange(false)}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button disabled={pending} onClick={onConfirm} variant="destructive">
            {pending && <LoaderCircle className="animate-spin" />}
            Archivar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
