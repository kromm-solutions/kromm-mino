import type * as React from "react"
import { cn } from "cn"

export function PageLayout({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-6 p-4 sm:p-6 lg:px-8 lg:py-6",
        className
      )}
      {...props}
    />
  )
}
