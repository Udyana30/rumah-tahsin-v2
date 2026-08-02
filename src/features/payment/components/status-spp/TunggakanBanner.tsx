"use client"

import * as React from "react"
import { AlertTriangle, Users, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { ArrearEntry } from "../../utils/spp-arrears"

interface TunggakanBannerProps {
  arrears: ArrearEntry[]
  minMonths: number
  onMinMonthsChange: (n: number) => void
}

const FILTER_OPTIONS = [
  { label: "Semua", value: 0 },
  { label: "≥ 1 Bulan", value: 1 },
  { label: "≥ 2 Bulan", value: 2 },
  { label: "≥ 3 Bulan", value: 3 },
]

export function TunggakanBanner({ arrears, minMonths, onMinMonthsChange }: TunggakanBannerProps) {
  const totalStudents = arrears.length
  const kritis = arrears.filter((e) => e.overdueMonthCount >= 3).length
  const displayed = minMonths > 0
    ? arrears.filter((e) => e.overdueMonthCount >= minMonths)
    : arrears
  const totalNominal = displayed.reduce((acc, e) => acc + e.estimatedNominal, 0)

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)

  return (
    <div className="mx-4 mb-3 rounded-xl bg-rose-500/[0.04] dark:bg-rose-900/10 border border-rose-500/12 dark:border-rose-500/10 overflow-hidden">
      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">

        {/* Left: Title + Stats */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-6.5 h-6.5 rounded-lg bg-rose-500/15 border border-rose-500/20 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400 whitespace-nowrap">
              Daftar Siswa Menunggak
            </span>
          </div>

          {/* Stat pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 bg-card/80 border border-border/20 rounded-lg px-2.5 py-1 shadow-sm text-[10px]">
              <Users className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="font-black text-foreground">{totalStudents}</span>
              <span className="text-muted-foreground font-semibold">siswa</span>
            </span>

            {kritis > 0 && (
              <span className="inline-flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-1 shadow-sm text-[10px]">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                <span className="font-black text-rose-600 dark:text-rose-400">{kritis}</span>
                <span className="text-muted-foreground font-semibold">kritis ≥3 bln</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 bg-card/80 border border-border/20 rounded-lg px-2.5 py-1 shadow-sm text-[10px]">
              <Wallet className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="font-black text-foreground">{formatRupiah(totalNominal)}</span>
              <span className="text-muted-foreground font-semibold">estimasi</span>
            </span>
          </div>
        </div>

        {/* Right: Quick filter */}
        <div className="flex items-center gap-0.5 shrink-0 bg-[#ebedf3] dark:bg-[#131722] p-1 rounded-xl border border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_#cfd4df,inset_-1px_-1px_2.5px_#ffffff] dark:shadow-[inset_1px_1px_2.5px_#0a0d13,inset_-1px_-1px_2.5px_#1e2433]">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onMinMonthsChange(opt.value)}
              className={cn(
                "px-2.5 h-6.5 text-[9px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer rounded-lg select-none whitespace-nowrap",
                minMonths === opt.value
                  ? "bg-rose-500 text-white shadow-[0_2px_5px_rgba(239,68,68,0.3)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
