import * as React from "react"
import { cn } from "@/lib/utils"

export type StudentStatusType = "Aktif" | "Cuti" | "Lulus" | "Keluar" | string

export interface StudentStatusBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  status: StudentStatusType
  showDot?: boolean
  size?: "sm" | "md" | "lg"
}

export const STUDENT_STATUS_CONFIG: Record<string, { badge: string; dot: string }> = {
  Aktif: {
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    dot: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
  },
  Cuti: {
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    dot: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]"
  },
  Lulus: {
    badge: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
    dot: "bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]"
  },
  Keluar: {
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
    dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]"
  }
}

export function getStudentStatusStyle(status: string) {
  return STUDENT_STATUS_CONFIG[status] || {
    badge: "bg-muted text-muted-foreground border-border/20",
    dot: "bg-muted-foreground"
  }
}

export function StudentStatusBadge({
  status,
  showDot = true,
  size = "md",
  className,
  ...props
}: StudentStatusBadgeProps) {
  const config = getStudentStatusStyle(status)

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[9px]",
    md: "px-2.5 py-0.5 text-[10px]",
    lg: "px-3 py-1 text-xs"
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 font-black uppercase tracking-widest rounded-full border shadow-xs select-none",
        sizeClasses[size],
        config.badge,
        className
      )}
      {...props}
    >
      {showDot && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", config.dot)} />}
      <span>{status}</span>
    </div>
  )
}
