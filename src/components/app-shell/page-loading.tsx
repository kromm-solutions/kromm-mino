import type * as React from "react"
import { LoaderCircle } from "lucide-react"
import { cn } from "cn"

export function PageLoading({
  children = "Cargando…",
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("grid min-h-64 place-items-center", className)}
      {...props}
    >
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        {children}
      </p>
    </div>
  )
}
