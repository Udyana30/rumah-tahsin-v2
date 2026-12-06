import {
  APP_TIMEZONE,
  INDO_MONTHS_LONG,
  extractCalendarDateParts,
  getTimeZoneDateParts,
} from "./date-utils"

export interface SppStartParts {
  year: number
  month: number // 1-12
  day: number
}

/**
 * SSOT helper untuk menentukan bulan mulai kewajiban SPP saat aktivasi/penempatan siswa.
 * Memprioritaskan `periode.bulanMulaiSpp` jika tersedia (mis. Januari 2027 meski bayar di Nov 2026),
 * dan hanya fallback ke tanggal saat ini (WIB) jika periode tidak memiliki bulanMulaiSpp.
 */
export function resolveSppStartInfo(periodeBulanMulaiSpp?: Date | string | null) {
  const now = new Date()
  const jakartaParts = getTimeZoneDateParts(now, APP_TIMEZONE) || {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  }
  const todayDateOnly = new Date(
    Date.UTC(jakartaParts.year, jakartaParts.month - 1, jakartaParts.day)
  )

  const sppParts = periodeBulanMulaiSpp
    ? extractCalendarDateParts(periodeBulanMulaiSpp, APP_TIMEZONE)
    : null
  const startParts = sppParts || jakartaParts
  const bulanMulaiSpp = new Date(Date.UTC(startParts.year, startParts.month - 1, 1))
  const initialMonthName = INDO_MONTHS_LONG[startParts.month - 1]
  const initialYear = startParts.year

  return {
    now,
    todayDateOnly,
    bulanMulaiSpp,
    initialMonthName,
    initialYear,
    label: `${initialMonthName} ${initialYear}`,
  }
}

/**
 * SSOT penentu awal kewajiban SPP siswa:
 * - Jika `bulanMulaiSpp` tersedia, SELALU gunakan `bulanMulaiSpp` (meskipun `tanggalDaftar` lebih awal,
 *   misalnya daftar/bayar di November 2026 untuk periode yang mulai SPP Januari 2027).
 * - Hanya fallback ke `tanggalDaftar` jika `bulanMulaiSpp` tidak ada (data legacy).
 */
export function getEffectiveSppStartParts(
  tanggalDaftar?: Date | string | null,
  bulanMulaiSpp?: Date | string | null
): SppStartParts | null {
  const sppParts = extractCalendarDateParts(bulanMulaiSpp, APP_TIMEZONE)
  if (sppParts) return sppParts
  return extractCalendarDateParts(tanggalDaftar, APP_TIMEZONE)
}

/**
 * Mengecek apakah `(targetYear, monthIndex [0..11])` berada SEBELUM periode mulai SPP siswa.
 * Jika pada bulan tersebut sudah ada transaksi tercatat (`monthStatus[monthIndex] > 0`),
 * maka tetap dianggap aktif agar riwayat pembayaran selalu tampil.
 */
export function isBeforeSppStartPeriod(
  monthIndex: number,
  targetYear: number,
  tanggalDaftar?: Date | string | null,
  bulanMulaiSpp?: Date | string | null,
  monthStatus?: number[]
): boolean {
  if (monthStatus && monthStatus[monthIndex] > 0) {
    return false
  }
  const startParts = getEffectiveSppStartParts(tanggalDaftar, bulanMulaiSpp)
  if (!startParts) return false

  const startYear = startParts.year
  const startMonthIdx = startParts.month - 1
  if (targetYear < startYear) return true
  if (targetYear === startYear && monthIndex < startMonthIdx) return true
  return false
}

/**
 * Mengecek apakah `(targetYear, monthIndex [0..11])` merupakan bulan pertama kewajiban SPP siswa.
 */
export function isEffectiveSppStartMonth(
  monthIndex: number,
  targetYear: number,
  tanggalDaftar?: Date | string | null,
  bulanMulaiSpp?: Date | string | null
): boolean {
  const startParts = getEffectiveSppStartParts(tanggalDaftar, bulanMulaiSpp)
  if (!startParts) return false
  return startParts.year === targetYear && startParts.month - 1 === monthIndex
}
