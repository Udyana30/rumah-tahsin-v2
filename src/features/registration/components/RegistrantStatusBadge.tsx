"use client"

import * as React from "react"
import { getStatusBadgeColor, getStatusDotColor, getStatusLabel } from "../utils/status-utils"
import { cn } from "@/lib/utils"

interface RegistrantStatusBadgeProps {
  status: string
  showDot?: boolean
  className?: string
  size?: "sm" | "md"
}

export function RegistrantStatusBadge({
  status,
  showDot = true,
  className,
  size = "md"
}: RegistrantStatusBadgeProps) {
  const badgeColor = getStatusBadgeColor(status)
  const dotColor = getStatusDotColor(status)
  const label = getStatusLabel(status)

  const sizeClasses = size === "sm" 
    ? "text-[9px] py-0.5 px-2 font-extrabold" 
    : "text-[10px] py-1 px-2.5 font-black"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border transition-colors select-none",
        sizeClasses,
        badgeColor,
        className
      )}
    >
      {showDot && (
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColor)} />
      )}
      <span>{label}</span>
    </span>
  )
}
