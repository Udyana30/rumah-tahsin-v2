/**
 * Pure SSOT aggregator for monthly student graduation (Lulus) & dropout (Keluar) counts.
 * Counts events at their effective transition month (`RiwayatStudiSiswa.tanggalMulai`),
 * not registration cohort month, so operational trends reflect when exits actually occurred.
 */

const MONTHS_SHORT_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const

const MONTHS_LONG_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const

export interface MonthlyRetentionPoint {
  bulanIndex: number
  bulan: string
  bulanNama: string
  tahun: number
  lulus: number
  keluar: number
}

export interface StudentRetentionInput {
  status?: string | null
  updatedAt?: Date | string | null
  riwayatStudi?: Array<{
    status: string
    tanggalMulai: Date | string
    createdAt?: Date | string | null
  }>
}

function getTimeMs(val: Date | string | null | undefined): number {
  if (!val) return 0
  const d = new Date(val)
  const t = d.getTime()
  return Number.isFinite(t) ? t : 0
}

export function computeMonthlyGraduationDropoutStats(
  students: StudentRetentionInput[],
  targetYear: number,
  referenceDate: Date = new Date()
): MonthlyRetentionPoint[] {
  const result: MonthlyRetentionPoint[] = Array.from({ length: 12 }, (_, idx) => ({
    bulanIndex: idx,
    bulan: MONTHS_SHORT_ID[idx],
    bulanNama: MONTHS_LONG_ID[idx],
    tahun: targetYear,
    lulus: 0,
    keluar: 0,
  }))

  // Gunakan batas akhir tanggal kalender hari ini dalam UTC karena kolom tanggalMulai bertipe @db.Date (UTC midnight)
  const endOfTodayUtcMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  )

  for (const s of students) {
    const historyList = Array.isArray(s.riwayatStudi) ? s.riwayatStudi : []

    // Urutkan kronologis terbaru (tanggalMulai DESC, lalu createdAt DESC) lalu pilih status efektif <= hari ini
    const effectiveRecord =
      [...historyList]
        .filter((r) => {
          const startMs = getTimeMs(r.tanggalMulai)
          return startMs > 0 && startMs <= endOfTodayUtcMs
        })
        .sort((a, b) => {
          const startDiff = getTimeMs(b.tanggalMulai) - getTimeMs(a.tanggalMulai)
          if (startDiff !== 0) return startDiff
          return getTimeMs(b.createdAt) - getTimeMs(a.createdAt)
        })[0] ?? null

    let terminalStatus: "Lulus" | "Keluar" | null = null
    let eventYear: number | null = null
    let eventMonthIdx: number | null = null

    if (effectiveRecord) {
      if (effectiveRecord.status === "Lulus" || effectiveRecord.status === "Keluar") {
        terminalStatus = effectiveRecord.status
        const d = new Date(effectiveRecord.tanggalMulai)
        eventYear = d.getUTCFullYear()
        eventMonthIdx = d.getUTCMonth()
      }
    } else if (s.status === "Lulus" || s.status === "Keluar") {
      // Fallback aman untuk data lama yang belum memiliki baris RiwayatStudiSiswa
      terminalStatus = s.status
      if (s.updatedAt) {
        const d = new Date(s.updatedAt)
        if (!isNaN(d.getTime())) {
          eventYear = d.getFullYear()
          eventMonthIdx = d.getMonth()
        }
      }
    }

    if (
      terminalStatus &&
      eventYear === targetYear &&
      eventMonthIdx !== null &&
      eventMonthIdx >= 0 &&
      eventMonthIdx < 12
    ) {
      if (terminalStatus === "Lulus") {
        result[eventMonthIdx].lulus++
      } else {
        result[eventMonthIdx].keluar++
      }
    }
  }

  return result
}
