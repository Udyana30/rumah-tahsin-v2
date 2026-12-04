"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"
import { Info } from "lucide-react"
import { cn } from "@/lib/utils"

const TooltipProvider = TooltipPrimitive.Provider
const Tooltip = TooltipPrimitive.Root
const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 12, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "z-[120] max-w-[260px] rounded-xl px-3 py-2 text-[11px] font-medium leading-relaxed",
        "bg-[#f8f9fc] text-slate-700 border border-black/8 shadow-[4px_4px_12px_rgba(15,23,42,0.12),-2px_-2px_8px_rgba(255,255,255,0.9)]",
        "dark:bg-[#1a2030]/95 dark:text-slate-200 dark:border-white/10 dark:backdrop-blur-md dark:shadow-[6px_6px_16px_rgba(0,0,0,0.55),-2px_-2px_8px_rgba(255,255,255,0.04)]",
        "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        "data-[side=bottom]:slide-in-from-top-1.5 data-[side=left]:slide-in-from-right-1.5 data-[side=right]:slide-in-from-left-1.5 data-[side=top]:slide-in-from-bottom-1.5",
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export interface InfoTooltipProps {
  content: React.ReactNode
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  className?: string
  iconClassName?: string
  contentClassName?: string
  ariaLabel?: string
}

/**
 * Komponen ikon informasi global dengan tooltip interaktif (hover, focus, & tap mobile).
 * Dirancang aman diletakkan di samping `<Label>` di dalam form maupun modal `<Dialog>`.
 */
export function InfoTooltip({
  content,
  side = "top",
  align = "center",
  className,
  iconClassName,
  contentClassName,
  ariaLabel = "Informasi tambahan",
}: InfoTooltipProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setOpen((prev) => !prev)
            }}
            className={cn(
              "inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground/75 hover:text-primary focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 transition-colors cursor-pointer shrink-0",
              className
            )}
          >
            <Info className={cn("w-3.5 h-3.5", iconClassName)} />
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} align={align} className={contentClassName}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
