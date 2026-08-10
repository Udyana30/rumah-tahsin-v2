"use client"

import { Calendar, Layers } from "lucide-react"
import { IconKelasInduk } from "@/components/icons"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { ArrearEntry } from "../../utils/spp-arrears"
import { INDO_MONTHS_LONG } from "@/utils/date-utils"

interface DetailTunggakanDialogProps {
  entry: ArrearEntry | null
  onClose: () => void
}

const formatRupiah = (val: number) => "Rp " + val.toLocaleString("id-ID")

export function DetailTunggakanDialog({
  entry,
  onClose,
}: DetailTunggakanDialogProps) {
  if (!entry) return null

  // Group overdue months by year
  const yearMap = new Map<number, number[]>()
  if (entry.overdueMonths && entry.overdueMonths.length > 0) {
    const sorted = [...entry.overdueMonths].sort(
      (a, b) => a.year - b.year || a.monthIndex - b.monthIndex
    )
    for (const item of sorted) {
      if (!yearMap.has(item.year)) {
        yearMap.set(item.year, [])
      }
      yearMap.get(item.year)!.push(item.monthIndex)
    }
  }

  const groupedYears = Array.from(yearMap.entries())

  return (
    <Dialog open={!!entry} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="bg-[#f0f2f8]/95 dark:bg-[#161b25]/95 border-border/15 max-w-md w-[92vw] sm:w-full rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        
        {/* Header */}
        <DialogHeader className="pb-3 border-b border-border/10">
          <DialogTitle className="text-sm font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/20 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-rose-500" />
            </div>
            <span>Rincian Tunggakan SPP</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1">
            Informasi lengkap daftar bulan SPP yang belum diselesaikan.
          </DialogDescription>
        </DialogHeader>

        {/* Student Profile Info Box */}
        <div className="p-3.5 rounded-xl bg-card border border-border/20 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 flex items-center justify-center text-white font-black text-xs shrink-0 select-none shadow-xs">
              {entry.nama
                .split(" ")
                .map((n) => n[0])
                .filter(Boolean)
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-black text-foreground truncate">{entry.nama}</h4>
              <p className="font-mono text-[10px] text-muted-foreground">{entry.nis}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white border border-rose-600 shadow-xs">
                {entry.overdueMonthCount} Bulan
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/10 text-[10px]">
            {entry.kelas && (
              <span className="inline-flex items-center gap-1 font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">
                <IconKelasInduk className="w-3 h-3 shrink-0" />
                <span>{entry.kelas}</span>
              </span>
            )}
            {entry.kelompok && (
              <span className="inline-flex items-center gap-1 font-bold text-foreground/75 bg-muted/60 dark:bg-white/5 border border-border/30 px-2 py-0.5 rounded-md">
                <Layers className="w-3 h-3 shrink-0" />
                <span>{entry.kelompok}</span>
              </span>
            )}
          </div>
        </div>

        {/* Grouped Month List */}
        <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
          {groupedYears.length > 0 ? (
            groupedYears.map(([year, months]) => (
              <div key={year} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground px-1">
                  <span>Tahun {year}</span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">{months.length} Bulan</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {months.map((mIdx) => (
                    <div
                      key={mIdx}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-500/10 dark:bg-rose-950/30 border border-rose-500/20 text-rose-700 dark:text-rose-300 font-bold text-xs shadow-2xs text-center"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                      <span className="truncate">{INDO_MONTHS_LONG[mIdx]}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-6 text-xs text-muted-foreground">
              Tidak ada rincian bulan tunggakan.
            </div>
          )}
        </div>

        {/* Total Summary Footer — Replaces Bottom Buttons */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-rose-500/10 border border-rose-500/20 flex items-center justify-between shadow-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Total Estimasi Tunggakan</span>
            <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{entry.overdueMonthCount} bulan SPP</span>
          </div>
          <div className="text-right">
            <span className="text-sm sm:text-base font-black text-rose-600 dark:text-rose-400 block">
              {formatRupiah(entry.estimatedNominal)}
            </span>
          </div>
        </div>

      </DialogContent>
    </Dialog>
  )
}
