export type ReportMode = "summary" | "group_summary" | "detail"

export interface ReportMonthData {
  key: string // e.g. "jan", "feb"
  label: string // e.g. "Jan", "Feb"
}

export interface ReportSummaryRow {
  kelas?: string
  kelompok?: string
  siswa: number
  target: number
  [monthKey: string]: any
}

export interface ReportDetailRow {
  nis: string
  nama: string
  kelas?: string
  kelompok?: string
  target: number
  cutiMonths?: string[]      // lowercase month keys where student is on Cuti, e.g. ["agu"]
  inactiveMonths?: string[]  // lowercase month keys where student is Lulus/Keluar (no target)
  [monthKey: string]: any
}

export interface ReportStats {
  grandTotal: number
  grandTarget: number
  achievementPercent: number
  totalStudents: number
}

export interface ReportResponseData {
  mode: ReportMode
  bulan: string[] // Array of short month names e.g. ["Jan", "Feb", ...]
  rows: (ReportSummaryRow | ReportDetailRow)[]
  kelas?: string
  kelompok?: string
  tahun: number | "semua"
}

export interface ReportFilterState {
  tahun: number | "semua"
  bulanAwal: string
  bulanAkhir: string
  kelas: string
  kelompok: string
}
