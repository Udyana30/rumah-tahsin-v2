import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

export interface TactileTabItem {
  id: string
  label: React.ReactNode
  testId?: string
}

interface TactileTabsProps {
  tabs: TactileTabItem[]
  activeTab: string
  onChange: (id: string) => void
  layoutId?: string
  className?: string
  fullWidth?: boolean
}

export function TactileTabs({
  tabs,
  activeTab,
  onChange,
  layoutId = "activeTabIndicator",
  className,
  fullWidth = false
}: TactileTabsProps) {
  return (
    <div className={cn(
      "flex items-center gap-1 bg-[#ebedf3] dark:bg-[#131722] p-1 rounded-xl border border-black/5 dark:border-white/5 shadow-[inset_1.5px_1.5px_3.5px_#cfd4df,inset_-1.5px_-1.5px_3.5px_#ffffff] dark:shadow-[inset_1.5px_1.5px_3.5px_#0a0d13,inset_-1.5px_-1.5px_3.5px_#1e2433] h-9.5 shrink-0 relative overflow-hidden",
      fullWidth ? "w-full" : "",
      className
    )}>
      {tabs.map((t) => {
        const isActive = activeTab === t.id
        return (
          <button
            key={t.id}
            type="button"
            data-testid={t.testId}
            onClick={() => onChange(t.id)}
            className={cn(
              "relative px-4 h-7.5 text-[10px] font-black uppercase tracking-wider transition-colors duration-200 cursor-pointer rounded-lg z-10 select-none flex items-center justify-center",
              fullWidth ? "flex-1 w-full" : "",
              isActive
                ? "text-primary-foreground font-black"
                : "text-muted-foreground hover:text-foreground font-bold"
            )}
          >
            {isActive && (
              <motion.div
                layoutId={layoutId}
                className="absolute inset-0 bg-gradient-to-r from-primary to-pink-600 rounded-lg shadow-[0_2px_5px_rgba(236,72,153,0.35),inset_0_1.5px_1.5px_rgba(255,255,255,0.35)] z-0"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{t.label}</span>
          </button>
        )
      })}
    </div>
  )
}
