import { Payment } from "../types"
import { parseMonthStr } from "@/utils/date-utils"

/**
 * Checks if a month index (0..11) in selectedYear is before the student's registration/enrolment.
 * If the student has any setoran (lunas or verif) in that month, it is NEVER considered before registration.
 */
export function isBeforeRegistration(
  monthIndex: number,
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null,
  monthStatus?: number[]
): boolean {
  // If student has a recorded payment (lunas or waiting) in this month, it is active
  if (monthStatus && monthStatus[monthIndex] > 0) {
    return false
  }

  // Preference order for start date:
  // 1. If tanggalDaftar exists, use it.
  // 2. If bulanMulaiSpp exists and is earlier than tanggalDaftar (or if no tanggalDaftar), use it.
  let startDate: Date | null = null

  if (tanggalDaftar) {
    const d = new Date(tanggalDaftar)
    if (!isNaN(d.getTime())) startDate = d
  }

  if (bulanMulaiSpp) {
    const d = new Date(bulanMulaiSpp)
    if (!isNaN(d.getTime())) {
      if (!startDate || d < startDate) {
        startDate = d
      }
    }
  }

  if (!startDate) return false

  const startYear = startDate.getFullYear()
  const startMonth = startDate.getMonth() // 0-indexed

  if (selectedYear < startYear) return true
  if (selectedYear === startYear && monthIndex < startMonth) return true
  return false
}

export function isRegistrationMonth(
  monthIndex: number,
  selectedYear: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | null
): boolean {
  const targetStr = tanggalDaftar || bulanMulaiSpp
  if (!targetStr) return false
  const startDate = new Date(targetStr)
  if (isNaN(startDate.getTime())) return false
  return startDate.getFullYear() === selectedYear && startDate.getMonth() === monthIndex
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
