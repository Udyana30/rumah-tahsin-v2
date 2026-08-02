"use client"

import * as React from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Payment } from "../../types"
import { INDO_MONTHS_SHORT, INDO_MONTHS_LONG } from "@/utils/date-utils"
import { UserRoundX } from "lucide-react"
import {
  isBeforeRegistration,
  isRegistrationMonth,
  calculateMonthStatus,
  calculateActiveMonths,
  calculateLunasCount,
} from "../../utils/payment-helpers"
import { PreRegArea } from "./PreRegArea"

interface SppSummaryCardProps {
  payments: Payment[]
  tanggalDaftar: string | null
  bulanMulaiSpp?: string | null
  selectedYear: number
  onYearChange: (year: number) => void
  years: number[]
}

/** Number of pre-registration months for the selected year. */
function getPreRegMonthCount(
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null,
  monthStatus?: number[]
): number {
  let count = 0
  for (let i = 0; i < 12; i++) {
    if (isBeforeRegistration(i, selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus)) {
      count++
    } else {
      break
    }
  }
  return count
}

function formatRegisterMonthYear(tanggalDaftar: string | null, bulanMulaiSpp?: string | null): string {
  const targetStr = tanggalDaftar || bulanMulaiSpp
  if (!targetStr) return "—"
  const d = new Date(targetStr)
  if (isNaN(d.getTime())) return "—"
  const monthName = INDO_MONTHS_LONG[d.getMonth()]
  return `${monthName} ${d.getFullYear()}`
}

export function SppSummaryCard({
  payments,
  tanggalDaftar,
  bulanMulaiSpp,
  selectedYear,
  onYearChange,
  years,
}: SppSummaryCardProps) {
  const monthStatus = React.useMemo(() => {
    return calculateMonthStatus(payments, selectedYear)
  }, [payments, selectedYear])

  // Active months (after registration/SPP start date or months with payments)
  const activeMonths = React.useMemo(() => {
    return calculateActiveMonths(selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus)
  }, [selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus])

  const lunasCount = React.useMemo(() => {
    return calculateLunasCount(activeMonths, monthStatus)
  }, [activeMonths, monthStatus])

  // Check if the entire year is before registration and has no payments at all
  const isWholeYearPreReg = React.useMemo(() => {
    const hasAnyPayment = monthStatus.some((s) => s > 0)
    if (hasAnyPayment) return false

    const targetStr = tanggalDaftar || bulanMulaiSpp
    if (!targetStr) return false
    const regDate = new Date(targetStr)
    if (isNaN(regDate.getTime())) return false
    return selectedYear < regDate.getFullYear()
  }, [selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus])

  // Count of pre-registration months for the registration year
  const preRegMonthCount = React.useMemo(() => {
    return getPreRegMonthCount(selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus)
  }, [selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus])

  // Formatted registration label for tooltips
  const registrationLabel = React.useMemo(() => {
    return formatRegisterMonthYear(tanggalDaftar, bulanMulaiSpp)
  }, [tanggalDaftar, bulanMulaiSpp])

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-5">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-black text-foreground">Ringkasan SPP</h4>
        <Select
          value={String(selectedYear)}
          onValueChange={(v) => onYearChange(parseInt(v, 10))}
        >
          <SelectTrigger
            className="w-22 h-7.5 rounded-xl text-xs border-border/15 bg-card"
            data-testid="filter-tahun-detail"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-card border-border/15 text-xs">
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-black text-primary">{lunasCount}</span>
        <span className="text-xs text-muted-foreground font-bold">
          / {activeMonths.length} Bulan Lunas
        </span>
      </div>

      {isWholeYearPreReg ? (
        /* Entire year is pre-registration placeholder card */
        <div className="bg-foreground/[0.02] border border-dashed border-border/15 rounded-xl p-6 text-center flex flex-col items-center justify-center min-h-[178px] select-none">
          <UserRoundX className="w-8 h-8 text-slate-400/80 dark:text-slate-600/70 mb-2.5" strokeWidth={1.5} />
          <h5 className="text-xs font-black text-foreground mb-1">
            Belum Terdaftar pada Tahun {selectedYear}
          </h5>
          <p className="text-[10px] text-muted-foreground max-w-[210px] leading-relaxed">
            Siswa terdaftar mulai <span className="font-extrabold text-foreground">{formatRegisterMonthYear(tanggalDaftar, bulanMulaiSpp)}</span>.
          </p>
        </div>
      ) : (
        /* 12-month Grid (active + partitioned pre-registration blocks) */
        <div className="grid grid-cols-3 gap-2 relative">
          {/* Delegate pre-reg rendering to dedicated SRP component */}
          {preRegMonthCount > 0 && (
            <PreRegArea
              monthCount={preRegMonthCount}
              registrationLabel={registrationLabel}
            />
          )}

          {/* Active months */}
          {INDO_MONTHS_SHORT.map((m, i) => {
            const beforeReg = isBeforeRegistration(i, selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus)
            if (beforeReg) return null

            const isLunas = monthStatus[i] === 1
            const isWaiting = monthStatus[i] === 2

            return (
              <div
                key={m}
                className={`p-2 rounded-xl border text-center transition-all min-h-[46px] flex flex-col items-center justify-center ${
                  isLunas
                    ? "bg-green-500/10 border-green-500/25 text-green-700 dark:text-green-400"
                    : isWaiting
                    ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
                    : "bg-foreground/3 border-border/10 text-muted-foreground/50"
                }`}
              >
                <div className="text-[9px] uppercase font-black tracking-wider">{m}</div>
                <div className="text-[8px] mt-0.5 font-bold">
                  {isLunas ? "Lunas" : isWaiting ? "Verif" : "Belum"}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
