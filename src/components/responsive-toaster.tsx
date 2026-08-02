"use client"

import * as React from "react"
import { Toaster } from "sonner"
import { Loader2, CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react"

export function ResponsiveToaster() {
  const [position, setPosition] = React.useState<"top-center" | "bottom-right">("bottom-right")

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setPosition("top-center")
      } else {
        setPosition("bottom-right")
      }
    }
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return (
    <Toaster
      position={position}
      icons={{
        loading: <Loader2 className="w-4.5 h-4.5 text-rose-500 dark:text-rose-400 animate-spin shrink-0" />,
        success: <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400 shrink-0" />,
        error: <AlertCircle className="w-4.5 h-4.5 text-rose-500 dark:text-rose-400 shrink-0" />,
        info: <Info className="w-4.5 h-4.5 text-sky-500 dark:text-sky-400 shrink-0" />,
        warning: <AlertTriangle className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400 shrink-0" />
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-2xl border border-black/10 dark:border-white/10 backdrop-blur-xl shadow-xl select-none pointer-events-auto my-2 sm:mb-2 sm:mr-2 transition-all duration-200",
          title: "text-xs font-bold tracking-tight text-foreground leading-snug",
          description: "text-[11px] text-muted-foreground font-medium mt-0.5 leading-relaxed",
          icon: "flex items-center justify-center shrink-0 w-5 h-5",
          content: "flex flex-col flex-1 min-w-0 justify-center",
          success:
            "border-emerald-500/30 bg-[#f8fafc]/95 dark:bg-[#121621]/95 text-foreground shadow-[0_8px_24px_rgba(16,185,129,0.12),0_2px_8px_rgba(0,0,0,0.04)]",
          error:
            "border-rose-500/30 bg-[#f8fafc]/95 dark:bg-[#121621]/95 text-foreground shadow-[0_8px_24px_rgba(244,63,94,0.12),0_2px_8px_rgba(0,0,0,0.04)]",
          warning:
            "border-amber-500/30 bg-[#f8fafc]/95 dark:bg-[#121621]/95 text-foreground shadow-[0_8px_24px_rgba(245,158,11,0.12),0_2px_8px_rgba(0,0,0,0.04)]",
          info:
            "border-sky-500/30 bg-[#f8fafc]/95 dark:bg-[#121621]/95 text-foreground shadow-[0_8px_24px_rgba(14,165,233,0.12),0_2px_8px_rgba(0,0,0,0.04)]",
          loading:
            "border-rose-500/35 bg-[#f8fafc]/95 dark:bg-[#121621]/95 text-foreground shadow-[0_8px_24px_rgba(225,29,72,0.15),0_2px_8px_rgba(0,0,0,0.04)]"
        }
      }}
    />
  )
}
