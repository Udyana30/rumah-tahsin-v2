import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { formatRupiah } from "../utils/export-reports"

interface ReportStatItem {
  label: string
  value: string | number
  isCurrency?: boolean
  color: "indigo" | "amber" | "green" | "rose"
}

interface ReportStatsCardsProps {
  statsList: ReportStatItem[]
}

export function ReportStatsCards({ statsList }: ReportStatsCardsProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-3 select-none">
      {statsList.map((s, index) => (
        <motion.div
          layout
          key={s.label}
          onMouseEnter={() => setHoveredIndex(index)}
          onMouseLeave={() => setHoveredIndex(null)}
          className={`relative overflow-hidden bg-[#f0f2f8] dark:bg-[#161b25] border rounded-2xl p-5 group cursor-default transition-all duration-500 hover:-translate-y-0.5 select-none ${
            hoveredIndex === index
              ? s.color === "indigo"
                ? "border-indigo-500/20 shadow-[6px_6px_16px_rgba(99,102,241,0.12)]"
                : s.color === "amber"
                ? "border-amber-500/20 shadow-[6px_6px_16px_rgba(245,158,11,0.12)]"
                : s.color === "green"
                ? "border-emerald-500/20 shadow-[6px_6px_16px_rgba(16,185,129,0.12)]"
                : "border-rose-500/20 shadow-[6px_6px_16px_rgba(244,63,94,0.12)]"
              : "border-border/10 shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433]"
          }`}
        >
          {/* Paint fluid background transition scaling from top-right */}
          <AnimatePresence>
            {hoveredIndex === index && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 2.5, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute -right-4 -top-4 w-32 h-32 rounded-full -z-10 blur-xl ${
                  s.color === "indigo"
                    ? "bg-indigo-500/10 dark:bg-indigo-500/15"
                    : s.color === "amber"
                    ? "bg-amber-500/10 dark:bg-amber-500/15"
                    : s.color === "green"
                    ? "bg-emerald-500/10 dark:bg-emerald-500/15"
                    : "bg-rose-500/10 dark:bg-rose-500/15"
                }`}
              />
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between z-10 relative">
            <div>
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-wider transition-colors duration-300 group-hover:text-foreground/80">
                {s.label}
              </div>
              <motion.div
                key={String(s.value)}
                initial={{ scale: 0.9, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-2xl font-black text-foreground mt-1 tracking-tight"
              >
                {typeof s.value === "number" && s.isCurrency ? formatRupiah(s.value) : s.value}
              </motion.div>
            </div>

            {/* Visual Accent Glow Dot */}
            <span className="relative flex h-2.5 w-2.5 rounded-full">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  s.color === "indigo"
                    ? "bg-indigo-400"
                    : s.color === "amber"
                    ? "bg-amber-400"
                    : s.color === "green"
                    ? "bg-green-400"
                    : "bg-rose-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  s.color === "indigo"
                    ? "bg-indigo-500"
                    : s.color === "amber"
                    ? "bg-amber-500"
                    : s.color === "green"
                    ? "bg-green-500"
                    : "bg-rose-500"
                }`}
              />
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
