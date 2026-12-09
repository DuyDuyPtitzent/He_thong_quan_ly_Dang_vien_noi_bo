import * as React from "react"
import { cn } from "cn"
import { Progress as ProgressPrimitive } from "radix-ui"

function Progress({
  className,
  value,
  tone = "info",
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & { tone?: "neutral" | "info" | "success" }) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full",
        tone === "neutral" ? "bg-muted" : tone === "success" ? "bg-success-container" : "bg-info-container",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={`h-full w-full flex-1 transition-all ${tone === "neutral" ? "bg-muted-foreground" : tone === "success" ? "bg-success" : "bg-info"}`}
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
