"use client"

import { cn } from "@/lib/utils"

interface SectionHeaderProps {
  icon?: React.ReactNode
  title: string
  desc?: string
  className?: string
}

export function SectionHeader({ icon, title, desc, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex items-start gap-3 pb-5 mb-6 border-b border-border", className)}>
      {icon && (
        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-base font-extrabold text-foreground tracking-tight">{title}</h3>
        {desc && <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>}
      </div>
    </div>
  )
}
