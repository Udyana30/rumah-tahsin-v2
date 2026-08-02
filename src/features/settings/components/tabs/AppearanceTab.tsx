"use client"

import * as React from "react"
import { Palette, Sun, Moon, Monitor } from "lucide-react"
import { useTheme } from "next-themes"
import { SectionHeader } from "../SectionHeader"
import { cn } from "@/lib/utils"

const THEMES = [
  { value: "light", label: "Terang", desc: "Tampilan bersih dan cerah", icon: Sun },
  { value: "dark", label: "Gelap", desc: "Mode malam yang nyaman di mata", icon: Moon },
  { value: "system", label: "Ikuti Sistem", desc: "Menyesuaikan pengaturan perangkat Anda", icon: Monitor },
]

export function AppearanceTab() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<Palette className="w-4 h-4 text-primary" />}
        title="Tampilan"
        desc="Pilih skema warna antarmuka sistem yang paling nyaman untuk digunakan."
      />

      {mounted && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
          {THEMES.map(({ value, label, desc, icon: Icon }) => {
            const isActive = theme === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                className={cn(
                  "relative flex flex-col items-start gap-3 p-4 rounded-2xl border-2 text-left transition-all duration-200 active:scale-95",
                  isActive
                    ? "border-primary bg-primary/8 shadow-[0_0_0_1px_rgba(var(--primary-rgb),0.15)]"
                    : "border-border hover:border-primary/40 hover:bg-muted/30 bg-card"
                )}
              >
                {isActive && (
                  <span className="absolute top-3 right-3 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                )}
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center",
                  isActive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                )}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className={cn("text-sm font-bold", isActive ? "text-primary" : "text-foreground")}>
                    {label}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
