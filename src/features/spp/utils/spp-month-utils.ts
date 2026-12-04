import {
  APP_TIMEZONE,
  INDO_MONTHS_LONG,
  INDO_MONTHS_SHORT,
  extractCalendarDateParts,
  getYearInTimeZone,
  parseMonthStr,
} from "@/utils/date-utils"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"
import type {
  PublicStudentSearchResult,
  StudentPaymentStatusResponse,
} from "../types/spp.types"

export type SppMonthStatusType =
  | "pre_reg"
  | "lunas"
  | "verif"
  | "cuti"
  | "lulus"
  | "keluar"
  | "unpaid"

export interface SppMonthDetail {
  index: number
  shortName: string
  fullName: string
  type: SppMonthStatusType
}

/**
 * Menentukan tahun/bulan mulai kewajiban SPP siswa secara sinkron dengan logika Bendahara
 * (memprioritaskan tanggal paling awal antara tanggalDaftar & bulanMulaiSpp).
 */
export function getEffectiveSppStartParts(
  tanggalDaftar?: Date | string | null,
  bulanMulaiSpp?: Date | string | null
): { year: number; month: number; day: number } | null {
  const regParts = extractCalendarDateParts(tanggalDaftar, APP_TIMEZONE)
  const sppParts = extractCalendarDateParts(bulanMulaiSpp, APP_TIMEZONE)

  if (!regParts) return sppParts
  if (!sppParts) return regParts

  const regScore = regParts.year * 12 + regParts.month
  const sppScore = sppParts.year * 12 + sppParts.month
  return sppScore < regScore ? sppParts : regParts
}

/**
 * Menghitung status 12 bulan SPP pada tahun tertentu secara timezone-safe (WIB/WITA/WIT)
 * serta mengenali seluruh variasi penulisan bulan Indonesia/Inggris (Agu/Agt/Aug/Dec/May).
 */
export function computeMonthStatusDetails(params: {
  student: PublicStudentSearchResult | null
  paymentStatus: StudentPaymentStatusResponse | null
  targetYear: number
  fallbackYear?: number
}): SppMonthDetail[] {
  const {
    student,
    paymentStatus,
    targetYear,
    fallbackYear = getYearInTimeZone(new Date(), APP_TIMEZONE),
  } = params

  if (!student) return []

  const studentObj = {
    ...student,
    ...(paymentStatus || {}),
  }

  const startParts = getEffectiveSppStartParts(
    studentObj.tanggalDaftar,
    studentObj.bulanMulaiSpp
  )
  const regYear = startParts ? startParts.year : null
  const regMonth = startParts ? startParts.month - 1 : null

  const paidMap = Array<number>(12).fill(0)
  if (paymentStatus?.payments) {
    const sorted = [...paymentStatus.payments].sort(
      (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
    )
    for (const p of sorted) {
      if (!p.bulan || !Array.isArray(p.bulan)) continue
      for (const bStr of p.bulan) {
        const parsed = parseMonthStr(bStr, fallbackYear)
        if (!parsed || parsed.year !== targetYear) continue
        const idx = parsed.month - 1
        if (idx < 0 || idx > 11) continue

        if (p.status === "Tervalidasi") {
          paidMap[idx] = 1
        } else if (p.status === "Menunggu" && paidMap[idx] !== 1) {
          paidMap[idx] = 2
        } else if (p.status === "Ditolak" && paidMap[idx] !== 1) {
          paidMap[idx] = 0
        }
      }
    }
  }

  return INDO_MONTHS_SHORT.map((shortName, idx) => {
    const hasRecordedPayment = paidMap[idx] === 1 || paidMap[idx] === 2
    const isBeforeReg =
      !hasRecordedPayment &&
      regYear !== null &&
      regMonth !== null &&
      (targetYear < regYear || (targetYear === regYear && idx < regMonth))
    const classStatus = getStudentClassStatusInMonth(
      studentObj,
      targetYear,
      idx,
      student.kelas
    )

    let type: SppMonthStatusType = "unpaid"
    if (isBeforeReg) type = "pre_reg"
    else if (classStatus.isCuti) type = "cuti"
    else if (classStatus.isLulusSystem || classStatus.isGraduatedFromClass) type = "lulus"
    else if (classStatus.isKeluarSystem) type = "keluar"
    else if (paidMap[idx] === 1) type = "lunas"
    else if (paidMap[idx] === 2) type = "verif"

    return {
      index: idx,
      shortName,
      fullName: INDO_MONTHS_LONG[idx],
      type,
    }
  })
}

/**
 * Memastikan bulan terpilih selalu berupa awalan berurutan (contiguous prefix) dari daftar bulan belum lunas.
 */
export function normalizeSequentialSelectedMonths(
  unpaidMonthsList: Pick<SppMonthDetail, "shortName">[],
  selectedMonths: string[]
): string[] {
  if (unpaidMonthsList.length === 0 || selectedMonths.length === 0) return []
  const selectedSet = new Set(selectedMonths)
  const result: string[] = []
  for (const m of unpaidMonthsList) {
    if (selectedSet.has(m.shortName)) {
      result.push(m.shortName)
    } else {
      break
    }
  }
  return result
}

/**
 * Menangani klik bulan SPP dengan validasi urutan ketat yang deterministik di semua perangkat.
 */
export function applySequentialMonthToggle(
  unpaidMonthsList: Pick<SppMonthDetail, "shortName" | "fullName">[],
  selectedMonths: string[],
  shortName: string
): { nextSelected: string[]; error?: string } {
  const prefix = normalizeSequentialSelectedMonths(unpaidMonthsList, selectedMonths)
  const clickedPos = unpaidMonthsList.findIndex((m) => m.shortName === shortName)
  if (clickedPos === -1) {
    return { nextSelected: prefix }
  }

  if (clickedPos < prefix.length) {
    return { nextSelected: prefix.slice(0, clickedPos) }
  }

  if (clickedPos === prefix.length) {
    return { nextSelected: [...prefix, shortName] }
  }

  const expected = unpaidMonthsList[prefix.length]
  return {
    nextSelected: prefix,
    error: expected
      ? `Pembayaran harus berurutan. Silakan pilih bulan ${expected.fullName} terlebih dahulu.`
      : "Pembayaran harus berurutan dari bulan paling awal yang belum lunas.",
  }
}

export interface PriorUnpaidYearInfo {
  year: number
  firstUnpaidShortName: string
  firstUnpaidFullName: string
  unpaidCount: number
}

/**
 * Memeriksa apakah ada tahun sebelumnya (sejak tanggal daftar santri hingga targetYear - 1)
 * yang masih memiliki tagihan SPP belum dibayar (`type === "unpaid"`).
 * Status `Menunggu` (`verif`) tidak menghalangi pembayaran tahun berikutnya.
 */
export function findEarliestPriorUnpaidYear(params: {
  student: PublicStudentSearchResult | null
  paymentStatus: StudentPaymentStatusResponse | null
  targetYear: number
  fallbackYear?: number
}): PriorUnpaidYearInfo | null {
  const {
    student,
    paymentStatus,
    targetYear,
    fallbackYear = getYearInTimeZone(new Date(), APP_TIMEZONE),
  } = params

  if (!student) return null

  const startParts = getEffectiveSppStartParts(
    paymentStatus?.tanggalDaftar ?? student.tanggalDaftar,
    paymentStatus?.bulanMulaiSpp ?? student.bulanMulaiSpp
  )
  const startYear = Math.max(
    2020,
    startParts ? startParts.year : Math.min(fallbackYear, targetYear) - 3
  )

  for (let yr = startYear; yr < targetYear; yr++) {
    const details = computeMonthStatusDetails({
      student,
      paymentStatus,
      targetYear: yr,
      fallbackYear,
    })
    const unpaid = details.filter((m) => m.type === "unpaid")
    if (unpaid.length > 0) {
      return {
        year: yr,
        firstUnpaidShortName: unpaid[0].shortName,
        firstUnpaidFullName: unpaid[0].fullName,
        unpaidCount: unpaid.length,
      }
    }
  }

  return null
}

/**
 * Menghasilkan daftar opsi tahun secara dinamis berdasarkan data siswa & tahun otoritatif saat ini
 * agar tetap konsisten di zona waktu WIB, WITA, WIT, maupun jika jam perangkat klien tidak akurat.
 */
export function buildDynamicYearOptions(params: {
  student?: PublicStudentSearchResult | null
  paymentStatus?: StudentPaymentStatusResponse | null
  referenceYear: number
  priorUnpaidYear?: number | null
  selectedYearStr?: string | null
  lookbackYears?: number
  lookaheadYears?: number
}): string[] {
  const {
    student,
    paymentStatus,
    referenceYear,
    priorUnpaidYear,
    selectedYearStr,
    lookbackYears = 2,
    lookaheadYears = 3,
  } = params

  const startParts = getEffectiveSppStartParts(
    paymentStatus?.tanggalDaftar ?? student?.tanggalDaftar,
    paymentStatus?.bulanMulaiSpp ?? student?.bulanMulaiSpp
  )

  let minYear = referenceYear
  if (startParts?.year) {
    minYear = Math.min(minYear, Math.max(2020, startParts.year))
  } else {
    minYear = Math.min(minYear, referenceYear - lookbackYears)
  }
  if (priorUnpaidYear) {
    minYear = Math.min(minYear, priorUnpaidYear)
  }

  let maxYear = referenceYear + lookaheadYears
  if (startParts?.year) {
    maxYear = Math.max(maxYear, startParts.year + 1)
  }

  if (paymentStatus?.payments) {
    for (const p of paymentStatus.payments) {
      if (!p.bulan) continue
      for (const bStr of p.bulan) {
        const parsed = parseMonthStr(bStr, referenceYear)
        if (parsed && parsed.year >= 2020) {
          minYear = Math.min(minYear, parsed.year)
          maxYear = Math.max(maxYear, parsed.year)
        }
      }
    }
  }

  const selYearNum = selectedYearStr ? parseInt(selectedYearStr, 10) : NaN
  if (!isNaN(selYearNum) && selYearNum >= 2020) {
    minYear = Math.min(minYear, selYearNum)
    maxYear = Math.max(maxYear, selYearNum)
  }

  const list: string[] = []
  for (let y = minYear; y <= maxYear; y++) {
    list.push(String(y))
  }
  return list
}

/**
 * Mengubah daftar indeks/nama bulan terurut menjadi teks rentang yang ringkas,
 * misalnya `[0..11]` -> `"Januari - Desember"` atau `[0..6]` -> `"Januari - Juli"`.
 */
export function formatMonthRangeLabel(
  months: Array<Pick<SppMonthDetail, "index" | "fullName">>
): string {
  if (!months || months.length === 0) return ""

  const sorted = [...months].sort((a, b) => a.index - b.index)
  const ranges: string[] = []
  let start = sorted[0]
  let prev = sorted[0]

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i]
    if (curr.index === prev.index + 1) {
      prev = curr
    } else {
      ranges.push(
        start.index === prev.index
          ? start.fullName
          : `${start.fullName} - ${prev.fullName}`
      )
      start = curr
      prev = curr
    }
  }

  ranges.push(
    start.index === prev.index
      ? start.fullName
      : `${start.fullName} - ${prev.fullName}`
  )

  return ranges.join(", ")
}
