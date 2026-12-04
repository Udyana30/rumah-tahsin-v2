import {
  INDO_MONTHS_LONG,
  INDO_MONTHS_SHORT,
  parseFlexibleDate,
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
 * Menghitung status 12 bulan SPP pada tahun tertentu secara timezone-safe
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
    fallbackYear = new Date().getFullYear(),
  } = params

  if (!student) return []

  const studentObj = {
    ...student,
    ...(paymentStatus || {}),
  }

  const regDate = parseFlexibleDate(student.tanggalDaftar)
  const regYear = regDate ? regDate.getFullYear() : null
  const regMonth = regDate ? regDate.getMonth() : null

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
    const isBeforeReg =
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
    fallbackYear = new Date().getFullYear(),
  } = params

  if (!student) return null

  const regDate = parseFlexibleDate(student.tanggalDaftar)
  const startYear = Math.max(
    2020,
    regDate ? regDate.getFullYear() : Math.min(fallbackYear, targetYear) - 3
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
