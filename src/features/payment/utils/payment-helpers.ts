import { Payment } from "../types"
import { parseMonthStr } from "@/utils/date-utils"
import {
  isBeforeSppStartPeriod,
  isEffectiveSppStartMonth,
} from "@/utils/spp-start-utils"

/**
 * Checks if a month index (0..11) in selectedYear is before the student's effective SPP start month.
 * Prioritizes `bulanMulaiSpp` (e.g. Jan 2027) over `tanggalDaftar` (e.g. Nov 2026).
 * If the student has any setoran (lunas or verif) in that month, it is NEVER considered before start.
 */
export function isBeforeRegistration(
  monthIndex: number,
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null,
  monthStatus?: number[]
): boolean {
  return isBeforeSppStartPeriod(
    monthIndex,
    selectedYear,
    tanggalDaftar,
    bulanMulaiSpp,
    monthStatus
  )
}

export function isRegistrationMonth(
  monthIndex: number,
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null
): boolean {
  return isEffectiveSppStartMonth(
    monthIndex,
    selectedYear,
    tanggalDaftar,
    bulanMulaiSpp
  )
}

// Build monthly status array (0 = belum, 1 = lunas, 2 = menunggu)
export function calculateMonthStatus(payments: Payment[], selectedYear: number): number[] {
  const arr = Array(12).fill(0)
  payments.forEach((p) => {
    p.detailPembayaran.forEach((d) => {
      const parsed = parseMonthStr(d.bulan, d.tahun)
      if (!parsed || parsed.year !== selectedYear) return
      const idx = parsed.month - 1
      if (p.status === "Tervalidasi") {
        arr[idx] = 1
      } else if (p.status === "Menunggu" && arr[idx] !== 1) {
        arr[idx] = 2
      }
    })
  })
  return arr
}

// Get active months (on or after SPP start date)
export function calculateActiveMonths(
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null,
  monthStatus?: number[]
): number[] {
  return Array.from({ length: 12 }, (_, i) => i).filter(
    (i) => !isBeforeRegistration(i, selectedYear, tanggalDaftar, bulanMulaiSpp, monthStatus)
  )
}

// Calculate total validated lunas months count
export function calculateLunasCount(
  activeMonths: number[],
  monthStatus: number[]
): number {
  return activeMonths.filter((i) => monthStatus[i] === 1).length
}
