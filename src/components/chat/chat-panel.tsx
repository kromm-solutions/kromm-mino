import { type FormEvent, type KeyboardEvent, useState } from "react"
import { MessageCircle, Send, Sparkles, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { IconTile } from "@/components/reui/icon-tile"

interface ChatPanelProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  agentName?: string
  agentRole?: string
}

type ChatMessage = {
  id: string
  author: "user" | "assistant"
  text: string
}

export function ChatPanel({
  open = false,
  onOpenChange,
  agentName = "Rune",
  agentRole = "Asistente operativo",
}: ChatPanelProps) {
  const [message, setMessage] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([])

  function sendMessage() {
    const text = message.trim()
    if (!text) return
    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-user`,
        author: "user",
        text,
      },
      {
        id: `${Date.now()}-assistant`,
        author: "assistant",
        text: `${agentName} aún es una vista previa de asistente. Mientras tanto puedes consultar Solicitudes, Reservas y Comunicados desde la barra lateral.`,
      },
    ])
    setMessage("")
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendMessage()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(600px,calc(100dvh-2rem))] w-[min(500px,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="flex flex-row items-center gap-2 border-b px-4 py-3 pr-12">
          <IconTile variant="frame" size="sm" aria-hidden="true">
            <Sparkles />
          </IconTile>
          <div className="grid min-w-0 gap-0.5 text-left">
            <DialogTitle className="truncate text-sm font-medium">
              {agentName}
            </DialogTitle>
            <DialogDescription className="truncate text-xs">
              {agentRole}
            </DialogDescription>
          </div>
          {messages.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="ml-auto"
              aria-label="Limpiar conversación"
              onClick={() => setMessages([])}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </DialogHeader>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-background p-4">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
              <IconTile variant="soft" size="default" aria-hidden="true">
                <MessageCircle />
              </IconTile>
              <p className="text-base font-medium text-foreground">
                Consulta rápida con {agentName}
              </p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Escribe una pregunta sobre tus condominios, solicitudes o
                reservas.
              </p>
            </div>
          ) : (
            messages.map((item) => (
              <div
                key={item.id}
                className={
                  item.author === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-primary px-3.5 py-2 text-sm text-primary-foreground"
                    : "mr-auto max-w-[85%] rounded-xl border bg-muted/40 px-3.5 py-2 text-sm text-foreground"
                }
              >
                {item.text}
              </div>
            ))
          )}
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2 border-t p-3">
          <form
            onSubmit={handleSubmit}
            className="flex w-full items-end gap-2 rounded-xl border bg-card p-2"
          >
            <textarea
              rows={1}
              placeholder="Escribe un mensaje…"
              aria-label="Escribe un mensaje"
              value={message}
              onChange={(event) => setMessage(event.currentTarget.value)}
              onKeyDown={handleKeyDown}
              className="max-h-40 min-h-9 w-full resize-none overflow-y-auto bg-transparent px-1.5 py-1.5 text-sm text-foreground outline-none"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!message.trim()}
              aria-label="Enviar mensaje"
            >
              <Send aria-hidden="true" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
