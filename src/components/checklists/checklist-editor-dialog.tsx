import { useEffect, useState } from "react"
import { LoaderCircle, Plus, Trash2 } from "lucide-react"
import type { Checklist, ChecklistInput } from "./checklists-api"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type DraftTask = { title: string; instructions: string }

function getInitialVersion(checklist: Checklist | null) {
  return (
    checklist?.versions.find((version) => version.status === "active") ??
    checklist?.versions[0] ??
    null
  )
}

export function ChecklistEditorDialog({
  open,
  onOpenChange,
  checklist,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  checklist: Checklist | null
  saving: boolean
  onSave: (input: ChecklistInput) => Promise<void>
}) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [tasks, setTasks] = useState<DraftTask[]>([
    { title: "", instructions: "" },
  ])
  const [error, setError] = useState<string | null>(null)
  const sourceVersion = getInitialVersion(checklist)

  useEffect(() => {
    if (!open) return
    const version = getInitialVersion(checklist)
    setName(version?.name ?? "")
    setDescription(version?.description ?? "")
    setTasks(
      version?.tasks.length
        ? version.tasks.map((task) => ({
            title: task.title,
            instructions: task.instructions ?? "",
          }))
        : [{ title: "", instructions: "" }]
    )
    setError(null)
  }, [checklist, open])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedTasks = tasks
      .map((task) => ({
        title: task.title.trim(),
        instructions: task.instructions.trim() || null,
      }))
      .filter((task) => task.title.length > 0)
    if (normalizedTasks.length === 0) {
      setError("Agrega al menos una tarea con título.")
      return
    }
    setError(null)
    try {
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        tasks: normalizedTasks,
      })
      onOpenChange(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar la lista."
      )
    }
  }

  function updateTask(index: number, field: keyof DraftTask, value: string) {
    setTasks((current) =>
      current.map((task, taskIndex) =>
        taskIndex === index ? { ...task, [field]: value } : task
      )
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[min(90dvh,52rem)] sm:max-w-2xl sm:rounded-xl">
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <DialogHeader className="shrink-0 border-b p-5 pr-12 sm:p-6 sm:pr-14">
            <DialogTitle>
              {checklist ? "Nueva versión de checklist" : "Crear checklist"}
            </DialogTitle>
            <DialogDescription>
              {sourceVersion
                ? `Partirá de la versión ${sourceVersion.version}. La versión activa sigue vigente hasta que publiques esta.`
                : "Define las tareas que el equipo seguirá durante una ronda."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5 sm:p-6">
            <div className="grid gap-2">
              <label htmlFor="checklist-name" className="text-sm font-medium">
                Nombre
              </label>
              <Input
                id="checklist-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                required
                autoFocus
                placeholder="Ej. Revisión de áreas comunes"
              />
            </div>

            <div className="grid gap-2">
              <label
                htmlFor="checklist-description"
                className="text-sm font-medium"
              >
                Descripción{" "}
                <span className="text-muted-foreground">· Opcional</span>
              </label>
              <Textarea
                id="checklist-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={4000}
                rows={3}
                placeholder="Indica cuándo o cómo se utiliza esta lista."
              />
            </div>

            <section
              className="grid gap-3"
              aria-labelledby="checklist-tasks-title"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    id="checklist-tasks-title"
                    className="text-sm font-medium"
                  >
                    Tareas de la ronda
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Puedes ordenar las tareas al agregarlas.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={tasks.length >= 100}
                  onClick={() =>
                    setTasks((current) => [
                      ...current,
                      { title: "", instructions: "" },
                    ])
                  }
                >
                  <Plus aria-hidden="true" />
                  Agregar tarea
                </Button>
              </div>

              <ol className="grid gap-3">
                {tasks.map((task, index) => (
                  <li
                    key={index}
                    className="grid gap-3 rounded-xl border bg-muted/20 p-3 sm:p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-2 grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs text-muted-foreground">
                        {index + 1}
                      </span>
                      <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                        <Input
                          aria-label={`Título de la tarea ${index + 1}`}
                          value={task.title}
                          onChange={(event) =>
                            updateTask(index, "title", event.target.value)
                          }
                          maxLength={160}
                          placeholder="Título de la tarea"
                        />
                        <Input
                          aria-label={`Instrucciones de la tarea ${index + 1}`}
                          value={task.instructions}
                          onChange={(event) =>
                            updateTask(
                              index,
                              "instructions",
                              event.target.value
                            )
                          }
                          maxLength={2000}
                          placeholder="Instrucciones · Opcional"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Quitar tarea ${index + 1}`}
                        disabled={tasks.length === 1}
                        onClick={() =>
                          setTasks((current) =>
                            current.filter(
                              (_, taskIndex) => taskIndex !== index
                            )
                          )
                        }
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="shrink-0 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving && <LoaderCircle className="animate-spin" />}
              Guardar borrador
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
