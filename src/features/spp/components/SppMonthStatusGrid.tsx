"use client"

import * as React from "react"
import { Calendar, UserRoundX, Info } from "lucide-react"
import { StudentPaymentStatusResponse } from "../types/spp.types"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { INDO_MONTHS_SHORT } from "@/utils/date-utils"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 6 }, (_, i) => String(currentYear - 3 + i))

interface SppMonthStatusGridProps {
  student?: any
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

  // Determine row and column span for floating overlay text so it NEVER overlaps active month cards
  const fullRowsCount = rows.filter((r) => r.span === cols).length
  const overlayRowSpan = fullRowsCount > 0 ? fullRowsCount : 1
  const overlayColSpan = fullRowsCount > 0 ? cols : Math.min(cols, preRegCount)

  return (
    <>
      {rows.map((row, idx) => {
        const isFirst = idx === 0
        const isLast = idx === rows.length - 1
        const nextSpan = !isLast ? rows[idx + 1].span : 0

        const borderTop = isFirst ? "border-t" : ""
        const borderBottom = isLast ? "border-b" : ""
        const borderSides = "border-l border-r"
        const borderClass = `${borderTop} ${borderBottom} ${borderSides} border-dashed border-slate-300/70 dark:border-slate-700/60`

        // Corner rounding logic matching Bendahara page: straight/flush inside, rounded only on outer boundaries
        const roundTL = isFirst ? "rounded-tl-xl" : "rounded-tl-none"
        const roundTR = isFirst || row.span < cols ? "rounded-tr-xl" : "rounded-tr-none"
        const roundBL = isLast ? "rounded-bl-xl" : "rounded-bl-none"
        const roundBR = isLast || nextSpan < cols ? "rounded-br-xl" : "rounded-br-none"
        const roundClass = `${roundTL} ${roundTR} ${roundBL} ${roundBR}`

        const marginClass = !isFirst ? "-mt-2" : ""

        return (
          <div
            key={row.rowIndex}
            style={{ gridColumn: `span ${row.span} / span ${row.span}` }}
            title={`Belum Terdaftar (Terdaftar mulai ${registrationLabel})`}
            className={`bg-slate-200/40 dark:bg-slate-800/20 ${roundClass} ${borderClass} ${marginClass} min-h-[58px] select-none transition-all duration-150`}
          />
        )
      })}

      <div
        style={{
          gridColumn: `1 / span ${overlayColSpan}`,
          gridRow: `1 / span ${overlayRowSpan}`,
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
  student,
  studentTanggalDaftar,
  paymentStatus,
  selectedYear,
  onYearChange
}: SppMonthStatusGridProps) {
  const targetYearNum = parseInt(selectedYear, 10)

  // Map month index (0..11) to payment status (0: Belum, 1: Lunas, 2: Menunggu)
  const rawPaymentMap = React.useMemo(() => {
    const map = Array(12).fill(0)
    if (!paymentStatus?.payments) return map

    const sorted = [...paymentStatus.payments].sort(
      (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
    )
    for (const p of sorted) {
      if (!p.bulan || !Array.isArray(p.bulan)) continue
      for (const bStr of p.bulan) {
        const parts = bStr.trim().split(" ")
        const mName = parts[0]
        const yr = parts[1] ? parseInt(parts[1], 10) : currentYear
        if (yr === targetYearNum) {
          const idx = INDO_MONTHS_SHORT.findIndex(
            (m) => m.toLowerCase() === mName.slice(0, 3).toLowerCase()
          )
          if (idx !== -1) {
            if (p.status === "Tervalidasi") {
              map[idx] = 1
            } else if (p.status === "Menunggu" && map[idx] !== 1) {
              map[idx] = 2
            } else if (p.status === "Ditolak" && map[idx] !== 1) {
              map[idx] = 0
            }
          }
        }
      }
    }
    return map
  }, [paymentStatus, targetYearNum])

  const studentData = React.useMemo(() => {
    return {
      ...(student || {}),
      ...(paymentStatus || {})
    }
  }, [student, paymentStatus])

  // Evaluated status map for 12 months taking study history (Cuti, Lulus, Keluar) into account
  const monthDetails = React.useMemo(() => {
    return INDO_MONTHS_SHORT.map((bName, idx) => {
      const isBeforeReg = isBeforeRegistration(studentTanggalDaftar, targetYearNum, idx)
      const rawPay = rawPaymentMap[idx]
      const classStatus = getStudentClassStatusInMonth(studentData, targetYearNum, idx, studentData.kelas)

      let type: "pre_reg" | "lunas" | "verif" | "cuti" | "lulus" | "keluar" | "belum" = "belum"

      if (isBeforeReg) {
        type = "pre_reg"
      } else if (classStatus.isCuti) {
        type = "cuti"
      } else if (classStatus.isLulusSystem || classStatus.isGraduatedFromClass) {
        type = "lulus"
      } else if (classStatus.isKeluarSystem) {
        type = "keluar"
      } else if (rawPay === 1) {
        type = "lunas"
      } else if (rawPay === 2) {
        type = "verif"
      }

      return { bName, idx, type }
    })
  }, [studentTanggalDaftar, targetYearNum, rawPaymentMap, studentData])

  const activeMonthsCount = monthDetails.filter((m) => m.type !== "pre_reg" && m.type !== "cuti" && m.type !== "lulus" && m.type !== "keluar").length
  const lunasCount = monthDetails.filter((m) => m.type === "lunas").length

  const preRegCount = React.useMemo(() => {
    return monthDetails.filter((m) => m.type === "pre_reg").length
  }, [monthDetails])

  const isWholeYearPreReg = preRegCount === 12
  const regLabel = formatRegisterMonthYear(studentTanggalDaftar)

  return (
    <div className="bg-card rounded-2xl shadow-outset p-5 sm:p-6 space-y-4 border border-border/60 dark:border-white/15">
      {/* Header Bar */}
      <div className="border-b border-border/40 pb-3.5 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        {/* Top Row on Mobile: Title + Info Popover + Badge */}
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

            {/* Info Popover Legend Button */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="w-5 h-5 rounded-full bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-0.5"
                  title="Informasi Indikator Status SPP"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-3.5 text-xs space-y-2 shadow-xl border-border/60">
                <div className="font-extrabold text-foreground border-b border-border/40 pb-1.5 flex items-center justify-between">
                  <span>Keterangan Status SPP</span>
                  <span className="text-[10px] text-muted-foreground font-semibold">Tahun {selectedYear}</span>
                </div>
                <div className="space-y-1.5 font-semibold text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>Lunas (Sudah Diverifikasi)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span>Menunggu Verifikasi Pembayaran</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 border border-amber-600 shrink-0" />
                    <span>Cuti Studi (Bebas Kewajiban SPP)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                    <span>Siswa Lulus</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                    <span>Siswa Keluar</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-600 shrink-0" />
                    <span>Belum Terbayar</span>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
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
          {monthDetails.map(({ bName, idx, type }) => {
            if (idx < preRegCount) return null

            let containerStyles = "bg-background border-border/40 text-muted-foreground"
            let labelText = "Belum"
            let titleText = "Belum Bayar"

            if (type === "lunas") {
              containerStyles = "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold"
              labelText = "Lunas"
              titleText = "Lunas SPP"
            } else if (type === "verif") {
              containerStyles = "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 font-bold"
              labelText = "Menunggu"
              titleText = "Menunggu Verifikasi"
            } else if (type === "cuti") {
              containerStyles = "bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-400 font-extrabold"
              labelText = "Cuti"
              titleText = "Masa Cuti Studi (Bebas SPP)"
            } else if (type === "lulus") {
              containerStyles = "bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300 font-extrabold"
              labelText = "Lulus"
              titleText = "Status Siswa Lulus"
            } else if (type === "keluar") {
              containerStyles = "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 font-extrabold"
              labelText = "Keluar"
              titleText = "Status Siswa Keluar"
            }

            return (
              <div
                key={bName}
                title={titleText}
                className={`p-2.5 rounded-xl border text-center transition-all duration-200 flex flex-col items-center justify-center min-h-[58px] ${containerStyles}`}
              >
                <div className="text-xs font-black uppercase tracking-wider">{bName}</div>

                <div className="mt-1 flex items-center justify-center text-[9px] font-bold">
                  <span>{labelText}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
