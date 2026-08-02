"use client"

import * as React from "react"
import { Calendar, UserRoundX } from "lucide-react"
import { StudentPaymentStatusResponse } from "../types/spp.types"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const BULAN_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 6 }, (_, i) => String(currentYear - 3 + i))

interface SppMonthStatusGridProps {
  studentTanggalDaftar?: string | null
  paymentStatus: StudentPaymentStatusResponse | null
  selectedYear: string
  onYearChange: (year: string) => void
}

function isBeforeRegistration(
  tanggalDaftarInput: Date | string | null | undefined,
  targetYear: number,
  monthIndex: number
): boolean {
  if (!tanggalDaftarInput) return false
  const d = new Date(tanggalDaftarInput)
  if (isNaN(d.getTime())) return false

  const regYear = d.getFullYear()
  const regMonth = d.getMonth()

  if (regYear > targetYear) return true
  if (regYear < targetYear) return false
  return monthIndex < regMonth
}

function formatRegisterMonthYear(tanggalDaftarInput: string | null | undefined): string {
  if (!tanggalDaftarInput) return "—"
  const d = new Date(tanggalDaftarInput)
  if (isNaN(d.getTime())) return "—"
  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

function PreRegResponsiveGrid({ preRegCount, registrationLabel }: { preRegCount: number; registrationLabel: string }) {
  const [cols, setCols] = React.useState(3)

  React.useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth
      if (w >= 768) setCols(6)
      else if (w >= 640) setCols(4)
      else setCols(3)
    }
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const rows = React.useMemo(() => {
    if (preRegCount <= 0) return []
    const result: { rowIndex: number; span: number }[] = []
    let remaining = preRegCount
    let rIdx = 0
    while (remaining > 0) {
      const span = Math.min(cols, remaining)
      result.push({ rowIndex: rIdx, span })
      remaining -= span
      rIdx++
    }
    return result
  }, [preRegCount, cols])

  if (preRegCount <= 0) return null

  const colSpan = Math.min(cols, preRegCount)
  const rowSpan = rows.length

  return (
    <>
      {rows.map((row, idx) => {
        const isFirst = idx === 0
        const isLast = idx === rows.length - 1
        const borderTop = isFirst ? "border-t" : ""
        const borderBottom = isLast ? "border-b" : ""
        const borderSides = "border-l border-r"
        const borderClass = `${borderTop} ${borderBottom} ${borderSides} border-dashed border-slate-300/70 dark:border-slate-700/60`
        const marginClass = !isFirst ? "-mt-2" : ""

        return (
          <div
            key={row.rowIndex}
            style={{ gridColumn: `span ${row.span} / span ${row.span}` }}
            title={`Belum Terdaftar (Terdaftar mulai ${registrationLabel})`}
            className={`bg-slate-200/40 dark:bg-slate-800/20 rounded-xl ${borderClass} ${marginClass} min-h-[58px] select-none transition-all duration-150`}
          />
        )
      })}

      <div
        style={{
          gridColumn: `1 / span ${colSpan}`,
          gridRow: `1 / span ${rowSpan}`,
        }}
        className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center gap-1 z-10 select-none"
      >
        <UserRoundX className="w-4 h-4 text-slate-400 dark:text-slate-500" />
        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 text-center leading-tight">
          Belum Terdaftar
        </span>
      </div>
    </>
  )
}

export function SppMonthStatusGrid({
  studentTanggalDaftar,
  paymentStatus,
  selectedYear,
  onYearChange
}: SppMonthStatusGridProps) {
  const targetYearNum = parseInt(selectedYear, 10)

  // Map month index (0..11) to payment status (0: Belum, 1: Lunas, 2: Menunggu)
  const monthStatusMap = React.useMemo(() => {
    const map = Array(12).fill(0)
    if (!paymentStatus) return map

    paymentStatus.payments.forEach((p) => {
      p.bulan.forEach((bStr) => {
        const parts = bStr.trim().split(" ")
        const monthName = parts[0]
        const yr = parts[1] ? parseInt(parts[1], 10) : currentYear
        if (yr === targetYearNum) {
          const idx = BULAN_SHORT.findIndex((m) => m.toLowerCase() === monthName.slice(0, 3).toLowerCase())
          if (idx !== -1) {
            if (p.status === "Tervalidasi") {
              map[idx] = 1
            } else if (p.status === "Menunggu" && map[idx] !== 1) {
              map[idx] = 2
            }
          }
        }
      })
    })

    return map
  }, [paymentStatus, targetYearNum])

  const activeMonthsCount = BULAN_SHORT.filter(
    (_, idx) => !isBeforeRegistration(studentTanggalDaftar, targetYearNum, idx)
  ).length

  const lunasCount = BULAN_SHORT.filter((_, idx) => {
    const isBeforeReg = isBeforeRegistration(studentTanggalDaftar, targetYearNum, idx)
    return !isBeforeReg && monthStatusMap[idx] === 1
  }).length

  const preRegCount = React.useMemo(() => {
    return BULAN_SHORT.filter((_, idx) => isBeforeRegistration(studentTanggalDaftar, targetYearNum, idx)).length
  }, [studentTanggalDaftar, targetYearNum])

  const isWholeYearPreReg = preRegCount === 12
  const regLabel = formatRegisterMonthYear(studentTanggalDaftar)

  return (
    <div className="bg-card rounded-2xl shadow-outset p-5 sm:p-6 space-y-4 border border-border/60 dark:border-white/15">
      {/* Header Bar */}
      <div className="border-b border-border/40 pb-3.5 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        {/* Top Row on Mobile: Title + Badge */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-primary shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-foreground tracking-tight">
                Rekap Status
              </h3>
              <span className="text-[10px] sm:text-sm font-bold sm:font-black text-primary sm:text-foreground sm:ml-1">
                SPP Bulanan
              </span>
            </div>
          </div>

          {/* Badge aligned with Title on Mobile */}
          <span className="text-[10px] font-black text-primary bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20 whitespace-nowrap shrink-0 sm:hidden">
            {lunasCount} / {activeMonthsCount} Lunas
          </span>
        </div>

        {/* Controls: Dropdown on Mobile line 2; Badge + Dropdown on Desktop */}
        <div className="flex items-center justify-end gap-2.5">
          <span className="hidden sm:inline-block text-[10px] font-black text-primary bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20 whitespace-nowrap shrink-0">
            {lunasCount} / {activeMonthsCount} Lunas
          </span>

          <Select value={selectedYear} onValueChange={onYearChange}>
            <SelectTrigger className="w-24 h-8 rounded-lg text-xs font-bold bg-background border-border/60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={y} className="text-xs font-bold">
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid 12 Months or Unified Pre-registration Card */}
      {isWholeYearPreReg ? (
        <div className="bg-foreground/[0.02] border border-dashed border-border/20 rounded-2xl p-6 text-center flex flex-col items-center justify-center min-h-[140px] select-none space-y-2">
          <UserRoundX className="w-8 h-8 text-slate-400/80 dark:text-slate-600/70 mx-auto" strokeWidth={1.5} />
          <h5 className="text-xs font-black text-foreground">
            Belum Terdaftar pada Tahun {selectedYear}
          </h5>
          <p className="text-[10px] text-muted-foreground max-w-xs">
            Siswa terdaftar mulai <span className="font-extrabold text-foreground">{regLabel}</span>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 relative">
          {/* Render responsive merged pre-registration area if preRegCount > 0 */}
          {preRegCount > 0 && (
            <PreRegResponsiveGrid preRegCount={preRegCount} registrationLabel={regLabel} />
          )}

          {/* Render active months only (indices from preRegCount to 11) */}
          {BULAN_SHORT.map((bName, idx) => {
            if (idx < preRegCount) return null
            const status = monthStatusMap[idx]

            return (
              <div
                key={bName}
                title={
                  status === 1
                    ? "Lunas SPP"
                    : status === 2
                    ? "Menunggu Verifikasi"
                    : "Belum Bayar"
                }
                className={`p-2.5 rounded-xl border text-center transition-all duration-200 flex flex-col items-center justify-center min-h-[58px] ${
                  status === 1
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold"
                    : status === 2
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 font-bold"
                    : "bg-background border-border/40 text-muted-foreground"
                }`}
              >
                <div className="text-xs font-black uppercase tracking-wider">{bName}</div>

                <div className="mt-1 flex items-center justify-center text-[9px] font-bold">
                  {status === 1 ? (
                    <span className="text-emerald-600 dark:text-emerald-400">Lunas</span>
                  ) : status === 2 ? (
                    <span className="text-amber-600 dark:text-amber-400">Menunggu</span>
                  ) : (
                    <span className="text-muted-foreground/60">Belum</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
