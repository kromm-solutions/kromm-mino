import type * as React from "react"
import { cn } from "cn"

export function PageLayout({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6 p-4 sm:p-6 lg:p-8",
        className
      )}
      {...props}
    />
  )
}
