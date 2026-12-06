import { SppPerKelasRow, Kelas } from "../types"
import { APP_TIMEZONE, extractCalendarDateParts, getMonthIndex } from "@/utils/date-utils"

// =============================================================================
// SPP Arrears Computation Utility
// Computes which students have overdue SPP payments from enrollment date up to present.
// =============================================================================

export interface OverdueMonthItem {
  year: number
  monthIndex: number // 0-based month index (0=Jan … 11=Dec)
}

export interface ArrearEntry {
  nis: string
  nama: string
  kelas: string
  kelompok: string
  whatsapp: string | null
  tanggalDaftar: string | null
  overdueMonths: OverdueMonthItem[]
  overdueMonthIndices: number[] 
  overdueMonthCount: number
  estimatedNominal: number
  row: SppPerKelasRow
}

export function computeArrears(
  rows: SppPerKelasRow[],
  selectedYear: number,
  kelasList: Kelas[]
): ArrearEntry[] {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonthIndex = now.getMonth() // 0-based

  // Cutoff date for overdue months: up to last month (or current month if cutoff past)
  let cutoffYear = currentYear
  let cutoffMonthIndex = currentMonthIndex - 1
  if (cutoffMonthIndex < 0) {
    cutoffYear = currentYear - 1
    cutoffMonthIndex = 11
  }

  const result: ArrearEntry[] = []

  for (const row of rows) {
    // 1. Determine start year & start month index:
    //    - If `bulanMulaiSpp` is set, SPP obligation starts directly on `bulanMulaiSpp` (initial paid month is in paidSet).
    //    - Otherwise fallback to legacy `tanggalDaftar` + 1 month rule.
    let startYear = selectedYear
    let startMonthIndex = 0

    const explicitSppParts = extractCalendarDateParts(row.bulanMulaiSpp, APP_TIMEZONE)
    if (explicitSppParts) {
      startYear = explicitSppParts.year
      startMonthIndex = explicitSppParts.month - 1
    } else if (row.tanggalDaftar) {
      const regParts = extractCalendarDateParts(row.tanggalDaftar, APP_TIMEZONE)
      if (regParts) {
        const regYear = regParts.year
        const regMonth = regParts.month - 1

        // Legacy fallback: SPP obligation begins the month AFTER enrollment
        if (regMonth === 11) {
          startYear = regYear + 1
          startMonthIndex = 0
        } else {
          startYear = regYear
          startMonthIndex = regMonth + 1
        }
      }
    }

    // Skip if registration start date is after the cutoff date
    if (startYear > cutoffYear || (startYear === cutoffYear && startMonthIndex > cutoffMonthIndex)) {
      continue
    }

    // 2. Build set of paid months for O(1) lookup
    const paidSet = new Set<string>()
    if (Array.isArray(row.riwayatPembayaran) && row.riwayatPembayaran.length > 0) {
      for (const pay of row.riwayatPembayaran) {
        const idx = getMonthIndex(pay.bulan) // 1..12
        if (idx >= 1 && idx <= 12) {
          paidSet.add(`${pay.tahun}-${idx - 1}`)
        }
      }
    } else if (Array.isArray(row.pembayaran)) {
      row.pembayaran.forEach((status, idx) => {
        if (status === 1) {
          paidSet.add(`${selectedYear}-${idx}`)
        }
      })
    }

    // 3. Collect all overdue month items across years
    const overdueMonths: OverdueMonthItem[] = []
    for (let y = startYear; y <= cutoffYear; y++) {
      const minY = y === startYear ? startMonthIndex : 0
      const maxY = y === cutoffYear ? cutoffMonthIndex : 11

      for (let m = minY; m <= maxY; m++) {
        const key = `${y}-${m}`
        if (!paidSet.has(key)) {
          overdueMonths.push({ year: y, monthIndex: m })
        }
      }
    }

    if (overdueMonths.length === 0) continue

    // 4. Overdue month indices for current selected year (for compatibility)
    const overdueMonthIndices = overdueMonths
      .filter((item) => item.year === selectedYear)
      .map((item) => item.monthIndex)

    const classObj = kelasList.find((k) => k.nama === row.kelas)
    const biaya = row.biaya || classObj?.biaya || 150000

    result.push({
      nis: row.nis,
      nama: row.nama,
      kelas: row.kelas,
      kelompok: row.kelompok,
      whatsapp: row.whatsapp,
      tanggalDaftar: row.tanggalDaftar,
      overdueMonths,
      overdueMonthIndices,
      overdueMonthCount: overdueMonths.length,
      estimatedNominal: overdueMonths.length * biaya,
      row,
    })
  }

  // Sort: most overdue first
  return result.sort((a, b) => b.overdueMonthCount - a.overdueMonthCount)
}

/**
 * Formats overdue month items dynamically with year information:
 * - Single month: "Januari 2026"
 * - 2 months in same year: "Januari dan Februari 2026"
 * - 3+ consecutive months in same year: "Januari-Maret 2026"
 * - Different years separated by comma: "November dan Desember 2025, Januari-Maret 2026"
 */
export function formatDynamicArrearMonthsWithYear(
  items: OverdueMonthItem[],
  INDO_MONTHS_LONG: string[]
): string {
  if (!items || items.length === 0) return "-"

  // Sort by year asc, then monthIndex asc
  const sorted = [...items].sort((a, b) => a.year - b.year || a.monthIndex - b.monthIndex)

  // Group month indices by year
  const yearGroups = new Map<number, number[]>()
  for (const item of sorted) {
    if (!yearGroups.has(item.year)) {
      yearGroups.set(item.year, [])
    }
    yearGroups.get(item.year)!.push(item.monthIndex)
  }

  const resultByYear: string[] = []

  for (const [year, monthIndices] of yearGroups.entries()) {
    monthIndices.sort((a, b) => a - b)

    // Group consecutive month indices into sub-chunks for this year
    const subChunks: number[][] = []
    let currentChunk: number[] = [monthIndices[0]]

    for (let i = 1; i < monthIndices.length; i++) {
      if (monthIndices[i] === monthIndices[i - 1] + 1) {
        currentChunk.push(monthIndices[i])
      } else {
        subChunks.push(currentChunk)
        currentChunk = [monthIndices[i]]
      }
    }
    subChunks.push(currentChunk)

    const formattedSubChunks = subChunks.map((chunk) => {
      if (chunk.length === 1) {
        return INDO_MONTHS_LONG[chunk[0]]
      }
      if (chunk.length === 2) {
        return `${INDO_MONTHS_LONG[chunk[0]]} dan ${INDO_MONTHS_LONG[chunk[1]]}`
      }
      return `${INDO_MONTHS_LONG[chunk[0]]} - ${INDO_MONTHS_LONG[chunk[chunk.length - 1]]}`
    })

    const monthStr = formattedSubChunks.join(", ")
    resultByYear.push(`${monthStr} ${year}`)
  }

  return resultByYear.join(", ")
}

/**
 * Fallback helper for legacy single-year index arrays
 */
export function formatDynamicArrearMonths(
  monthIndices: number[],
  INDO_MONTHS_LONG: string[]
): string {
  if (!monthIndices || monthIndices.length === 0) return "-"

  const sorted = [...monthIndices].sort((a, b) => a - b)

  if (sorted.length === 1) {
    return INDO_MONTHS_LONG[sorted[0]]
  }

  if (sorted.length === 2) {
    if (sorted[1] === sorted[0] + 1) {
      return `${INDO_MONTHS_LONG[sorted[0]]} dan ${INDO_MONTHS_LONG[sorted[1]]}`
    }
    return `${INDO_MONTHS_LONG[sorted[0]]}, ${INDO_MONTHS_LONG[sorted[1]]}`
  }

  const chunks: number[][] = []
  let currentChunk: number[] = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) {
      currentChunk.push(sorted[i])
    } else {
      chunks.push(currentChunk)
      currentChunk = [sorted[i]]
    }
  }
  chunks.push(currentChunk)

  if (chunks.length === 1) {
    const chunk = chunks[0]
    if (chunk.length === 2) {
      return `${INDO_MONTHS_LONG[chunk[0]]} dan ${INDO_MONTHS_LONG[chunk[1]]}`
    }
    return `${INDO_MONTHS_LONG[chunk[0]]}-${INDO_MONTHS_LONG[chunk[chunk.length - 1]]}`
  }

  const formattedChunks = chunks.map((chunk) => {
    if (chunk.length === 1) {
      return INDO_MONTHS_LONG[chunk[0]]
    }
    if (chunk.length === 2) {
      return `${INDO_MONTHS_LONG[chunk[0]]}, ${INDO_MONTHS_LONG[chunk[1]]}`
    }
    return `${INDO_MONTHS_LONG[chunk[0]]}-${INDO_MONTHS_LONG[chunk[chunk.length - 1]]}`
  })

  return formattedChunks.join(", ")
}

