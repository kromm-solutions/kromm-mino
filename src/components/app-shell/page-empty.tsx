import type * as React from "react"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Empty } from "@/components/ui/empty"
import { cn } from "cn"

export function PageEmpty({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Frame>) {
  return (
    <Frame className={className} {...props}>
      <FramePanel>
        <Empty className={cn("items-start border-0 p-0 text-left")}>
          {children}
        </Empty>
      </FramePanel>
    </Frame>
  )
}
