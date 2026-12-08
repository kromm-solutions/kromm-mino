import type * as React from "react"
import { cn } from "cn"

export function PageLayout({
  className,
  ...props
}: React.ComponentProps<"main">) {
  return (
    <main
      className={cn("flex w-full flex-col gap-6 p-4 sm:p-6 lg:p-8", className)}
      {...props}
    />
  )
}
