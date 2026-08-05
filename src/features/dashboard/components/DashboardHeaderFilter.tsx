import * as React from "react"
import { Calendar, Filter, UserPlus, CreditCard } from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { INDO_MONTHS_SHORT, INDO_MONTHS_LONG } from "@/utils/date-utils"

export type DashboardViewMode = "pendaftaran" | "pembayaran"

interface DashboardHeaderFilterProps {
  selectedYear: string
  setSelectedYear: (year: string) => void
  selectedMonth: string
  setSelectedMonth: (month: string) => void
  showModeToggle?: boolean
  mode?: DashboardViewMode
  setMode?: (mode: DashboardViewMode) => void
}

// ── 3D Mode Toggle Switcher (Pendaftaran vs Pembayaran SPP) ──
function DashboardModeToggle({
  mode = "pendaftaran",
  onChange,
}: {
  mode: DashboardViewMode
  onChange: (m: DashboardViewMode) => void
}) {
  const isPendaftaran = mode === "pendaftaran"

  // w-[124px] p-1: knob = 28px (w-7). Knob x-travel = 88px
  const knobX = isPendaftaran ? 0 : 88

  return (
    <button
      type="button"
      onClick={() => onChange(isPendaftaran ? "pembayaran" : "pendaftaran")}
      className={cn(
        "relative flex items-center w-[124px] h-9 rounded-full p-1 cursor-pointer select-none shrink-0 overflow-hidden transition-all duration-300 ease-in-out border",
        isPendaftaran
          ? "bg-gradient-to-r from-emerald-100/90 via-emerald-50 to-emerald-100/80 dark:from-emerald-950/40 dark:via-emerald-900/30 dark:to-emerald-950/40 border-emerald-200 dark:border-emerald-800/40 shadow-[inset_1.5px_1.5px_3px_rgba(16,185,129,0.12),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.8)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.5),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)]"
          : "bg-gradient-to-r from-pink-100/90 via-pink-50 to-pink-100/80 dark:from-pink-950/40 dark:via-pink-900/30 dark:to-pink-950/40 border-pink-200 dark:border-pink-800/40 shadow-[inset_1.5px_1.5px_3px_rgba(236,72,153,0.12),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.8)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.5),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.05)]"
      )}
      title={isPendaftaran ? "Beralih ke Mode Pembayaran SPP" : "Beralih ke Mode Pendaftaran"}
    >
      {/* Text RIGHT — visible when knob is on LEFT (Pendaftaran Mode) */}
      <div
        className={cn(
          "absolute left-[32px] right-1 top-0 bottom-0 flex items-center justify-center transition-all duration-200 ease-in-out pointer-events-none z-0",
          isPendaftaran ? "opacity-100 translate-x-0" : "opacity-0 translate-x-1"
        )}
      >
        <span className="text-[7.5px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 whitespace-nowrap leading-none">
          PENDAFTARAN
        </span>
      </div>

      {/* Text LEFT — visible when knob is on RIGHT (Pembayaran Mode) */}
      <div
        className={cn(
          "absolute left-1 right-[32px] top-0 bottom-0 flex items-center justify-center transition-all duration-200 ease-in-out pointer-events-none z-0",
          !isPendaftaran ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1"
        )}
      >
        <span className="text-[7.5px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 whitespace-nowrap leading-none">
          PEMBAYARAN
        </span>
      </div>

      {/* Sliding 3D Knob */}
      <motion.div
        className={cn(
          "absolute top-1 left-1 w-7 h-7 rounded-full z-10 flex items-center justify-center transition-colors duration-300 ease-in-out",
          "bg-gradient-to-b from-white via-slate-50 to-[#eef1f6] dark:from-[#252c3d] dark:via-[#1e2433] dark:to-[#161c28]",
          "border border-white/80 dark:border-white/10",
          "shadow-[1.5px_1.5px_4px_rgba(0,0,0,0.18),_-1px_-1px_3px_rgba(255,255,255,0.9),_inset_0_1px_1px_rgba(255,255,255,0.8)]",
          "dark:shadow-[2px_2px_5px_rgba(0,0,0,0.6),_-1px_-1px_3px_rgba(255,255,255,0.05),_inset_0_1px_1px_rgba(255,255,255,0.15)]"
        )}
        initial={false}
        animate={{ x: knobX }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
      >
        <div className="relative w-3.5 h-3.5 flex items-center justify-center">
          <UserPlus
            className={cn(
              "w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 transition-opacity duration-200 ease-in-out absolute inset-0",
              isPendaftaran ? "opacity-100" : "opacity-0"
            )}
          />
          <CreditCard
            className={cn(
              "w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0 transition-opacity duration-200 ease-in-out absolute inset-0",
              !isPendaftaran ? "opacity-100" : "opacity-0"
            )}
          />
        </div>
      </motion.div>
    </button>
  )
}

export function DashboardHeaderFilter({
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth,
  showModeToggle = false,
  mode = "pendaftaran",
  setMode,
}: DashboardHeaderFilterProps) {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonthIdx = now.getMonth() // 0-indexed (e.g. 7 for August)

  const YEARS: string[] = []
  for (let y = 2024; y <= currentYear; y++) {
    YEARS.push(y.toString())
  }

  // Determine if selected year is current or future year
  const isCurrentYear = parseInt(selectedYear, 10) >= currentYear

  // Filter available months up to current real-time month if selected year is current year
  const availableMonths = React.useMemo(() => {
    const months = INDO_MONTHS_SHORT.map((val: string, idx: number) => ({
      value: val,
      label: INDO_MONTHS_LONG[idx],
      index: idx
    }))

    if (isCurrentYear) {
      return months.filter((m) => m.index <= currentMonthIdx)
    }
    return months
  }, [isCurrentYear, currentMonthIdx])

  // Ensure selectedMonth doesn't point to a future month when changing year
  React.useEffect(() => {
    if (isCurrentYear && selectedMonth !== "semua") {
      const selectedIdx = INDO_MONTHS_SHORT.indexOf(selectedMonth)
      if (selectedIdx > currentMonthIdx) {
        setSelectedMonth(INDO_MONTHS_SHORT[currentMonthIdx])
      }
    }
  }, [selectedYear, isCurrentYear, selectedMonth, currentMonthIdx, setSelectedMonth])

  const MONTHS = [
    { value: "semua", label: `Semua Bulan (Jan - ${INDO_MONTHS_SHORT[isCurrentYear ? currentMonthIdx : 11]})` },
    ...availableMonths
  ]

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-border/10">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="dashboard-title">
          Dashboard
        </h1>
        <p className="text-xs text-muted-foreground">
          Ringkasan eksekutif aktivitas akademik dan keuangan.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Date Filter Chip */}
        <div className="flex items-center gap-2.5 p-1 rounded-xl bg-background border border-border/15 shadow-outset">
          <div className="flex items-center gap-1.5 pl-2.5">
            <Calendar className="w-4 h-4 text-primary" />
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-24 h-8 text-xs border-none bg-transparent shadow-none hover:bg-foreground/5 rounded-lg focus:ring-0">
                <SelectValue placeholder="Tahun" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border/30">
                {YEARS.map((y) => (
                  <SelectItem key={y} value={y} className="text-xs rounded-lg">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="h-4 w-px bg-border/20" />
          <div className="flex items-center gap-1.5 pl-1">
            <Filter className="w-4 h-4 text-primary" />
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-40 h-8 text-xs border-none bg-transparent shadow-none hover:bg-foreground/5 rounded-lg focus:ring-0">
                <SelectValue placeholder="Bulan" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border/30">
                {MONTHS.map((m) => (
                  <SelectItem key={m.value} value={m.value} className="text-xs rounded-lg">
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 3D Mode Toggle Chip for Master Data / Admin */}
        {showModeToggle && setMode && (
          <DashboardModeToggle mode={mode} onChange={setMode} />
        )}
      </div>
    </div>
  )
}

