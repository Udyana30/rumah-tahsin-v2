import { SppPerKelasRow, Kelas } from "../types"

// =============================================================================
// SPP Arrears Computation Utility
// Computes which students have overdue SPP payments for a given year.
// "Overdue" = months from after registration up to (not including) current month
// where pembayaran[i] === 0.
// =============================================================================

export interface ArrearEntry {
  nis: string
  nama: string
  kelas: string
  kelompok: string
  whatsapp: string | null
  tanggalDaftar: string | null
  overdueMonthIndices: number[] // 0-based month indices (0=Jan … 11=Dec)
  overdueMonthCount: number
  estimatedNominal: number     // overdueMonthCount × biaya kelas
  row: SppPerKelasRow          // original row (for ReminderSppDialog)
}

export function computeArrears(
  rows: SppPerKelasRow[],
  selectedYear: number,
  kelasList: Kelas[]
): ArrearEntry[] {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonthIndex = now.getMonth() // 0-based

  const result: ArrearEntry[] = []

  for (const row of rows) {
    // Skip future years
    if (selectedYear > currentYear) continue

    // Determine start month obligation (month after registration)
    let startMonthIndex = 0
    if (row.tanggalDaftar) {
      const regDate = new Date(row.tanggalDaftar)
      if (!isNaN(regDate.getTime())) {
        const regYear = regDate.getFullYear()
        const regMonth = regDate.getMonth()
        if (regYear > selectedYear) continue            // not enrolled yet
        if (regYear === selectedYear) {
          startMonthIndex = regMonth + 1                // month after enrollment
        }
        // if regYear < selectedYear → start from Jan (index 0)
      }
    }

    // Determine end month: last month for current year, Dec for past years
    const endMonthIndex =
      selectedYear === currentYear ? currentMonthIndex - 1 : 11

    if (endMonthIndex < 0 || endMonthIndex < startMonthIndex) continue

    // Collect overdue month indices
    const overdueMonthIndices: number[] = []
    for (let i = startMonthIndex; i <= endMonthIndex; i++) {
      if (row.pembayaran[i] === 0) {
        overdueMonthIndices.push(i)
      }
    }

    if (overdueMonthIndices.length === 0) continue

    const classObj = kelasList.find((k) => k.nama === row.kelas)
    const biaya = classObj?.biaya ?? 150000

    result.push({
      nis: row.nis,
      nama: row.nama,
      kelas: row.kelas,
      kelompok: row.kelompok,
      whatsapp: row.whatsapp,
      tanggalDaftar: row.tanggalDaftar,
      overdueMonthIndices,
      overdueMonthCount: overdueMonthIndices.length,
      estimatedNominal: overdueMonthIndices.length * biaya,
      row,
    })
  }

  // Sort: most overdue first
  return result.sort((a, b) => b.overdueMonthCount - a.overdueMonthCount)
}

/**
 * Helper to format arrear month indices dynamically:
 * - 1 month: "Januari"
 * - 2 months: "Januari dan Februari"
 * - 3+ consecutive months: "Januari-Maret"
 * - Multi-group / non-consecutive: "Januari, Juni-Agustus"
 */
export function formatDynamicArrearMonths(
  monthIndices: number[],
  INDO_MONTHS_LONG: string[]
): string {
  if (!monthIndices || monthIndices.length === 0) return "-"

  const sorted = [...monthIndices].sort((a, b) => a - b)

  // 1 month
  if (sorted.length === 1) {
    return INDO_MONTHS_LONG[sorted[0]]
  }

  // 2 months
  if (sorted.length === 2) {
    if (sorted[1] === sorted[0] + 1) {
      return `${INDO_MONTHS_LONG[sorted[0]]} dan ${INDO_MONTHS_LONG[sorted[1]]}`
    } else {
      return `${INDO_MONTHS_LONG[sorted[0]]}, ${INDO_MONTHS_LONG[sorted[1]]}`
    }
  }

  // 3+ months — group into consecutive chunks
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

  // Single chunk containing all months
  if (chunks.length === 1) {
    const chunk = chunks[0]
    if (chunk.length === 2) {
      return `${INDO_MONTHS_LONG[chunk[0]]} dan ${INDO_MONTHS_LONG[chunk[1]]}`
    }
    return `${INDO_MONTHS_LONG[chunk[0]]}-${INDO_MONTHS_LONG[chunk[chunk.length - 1]]}`
  }

  // Multiple chunks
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
