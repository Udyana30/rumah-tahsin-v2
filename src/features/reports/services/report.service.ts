import { PaymentService } from "@/features/payment/services/payment.service"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"
import { isBeforeSppStartPeriod } from "@/utils/spp-start-utils"

const BULAN_OPT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

/**
 * Determines whether a student is within their active SPP obligation window in a given month.
 * Prioritizes `bulanMulaiSpp` (e.g. Jan 2027) over `tanggalDaftar` (e.g. Nov 2026).
 */
function isStudentEnrolledInMonth(
  tanggalDaftarInput: Date | string | null | undefined,
  bulanMulaiSppInput: Date | string | null | undefined,
  targetYear: number,
  monthIndex: number
): boolean {
  return !isBeforeSppStartPeriod(monthIndex, targetYear, tanggalDaftarInput, bulanMulaiSppInput)
}

export class ReportService {
  /**
   * Helper function to calculate report data for a single specific year.
   */
  static async getReportDataSingleYear(filters: {
    tahun: number
    bulanAwal?: string
    bulanAkhir?: string
    kelas?: string
    kelompok?: string
  }) {
    const targetYear = filters.tahun
    const bulanAwal = filters.bulanAwal || "Jan"
    const bulanAkhir = filters.bulanAkhir || "Des"
    const kelasParam = filters.kelas || "semua"
    const kelompokParam = filters.kelompok || "semua"

    const idxAwal = Math.max(0, BULAN_OPT.indexOf(bulanAwal))
    const idxAkhir = BULAN_OPT.indexOf(bulanAkhir) !== -1 ? BULAN_OPT.indexOf(bulanAkhir) : 11
    const activeMonthIndices: number[] = []
    const bulanLabels: string[] = []

    for (let i = Math.min(idxAwal, idxAkhir); i <= Math.max(idxAwal, idxAkhir); i++) {
      activeMonthIndices.push(i)
      bulanLabels.push(BULAN_OPT[i])
    }

    let mode: "summary" | "group_summary" | "detail" = "summary"
    if (kelasParam !== "semua" && kelompokParam === "semua") {
      mode = "group_summary"
    } else if (kelasParam !== "semua" && kelompokParam !== "semua") {
      mode = "detail"
    }

    const rawRows = await PaymentService.pembayaranPerKelas(kelasParam, targetYear, kelompokParam)

    if (mode === "detail") {
      const activeRawRows = rawRows.filter((r: any) =>
        activeMonthIndices.some((mIdx) => {
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) return false
          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)
          if (classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) return false
          return true
        }) || activeMonthIndices.some((mIdx) => r.pembayaran[mIdx] === 1)
      )

      const rows = activeRawRows.map((r: any) => {
        const monthValues: Record<string, number> = {}
        const cutiMonths: string[] = []
        const inactiveMonths: string[] = []
        let rowTotal = 0
        let studentTarget = 0
        const studentFee = r.biaya || 150000

        activeMonthIndices.forEach((mIdx) => {
          const mName = BULAN_OPT[mIdx].toLowerCase()
          const isPaid = r.pembayaran[mIdx] === 1
          const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0

          monthValues[mName] = paidAmount
          rowTotal += paidAmount

          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) {
            return // Before SPP start period — skip target
          }

          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)

          if (classStatus.isCuti) {
            cutiMonths.push(mName)
          } else if (classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) {
            inactiveMonths.push(mName)
          } else if (isPaid) {
            studentTarget += paidAmount
          } else {
            studentTarget += studentFee
          }
        })

        return {
          nis: r.nis,
          nama: r.nama,
          kelas: r.kelas,
          kelompok: r.kelompok,
          tanggalDaftar: r.tanggalDaftar,
          bulanMulaiSpp: r.bulanMulaiSpp,
          biaya: studentFee,
          target: studentTarget,
          total: rowTotal,
          cutiMonths,
          inactiveMonths,
          ...monthValues
        }
      })

      return {
        mode,
        bulan: bulanLabels,
        rows,
        kelas: kelasParam,
        kelompok: kelompokParam,
        tahun: targetYear
      }
    } else if (mode === "group_summary") {
      const groupMap = new Map<string, { studentCount: number; monthTotals: number[]; targetTotal: number }>()

      for (const r of rawRows) {
        const isActiveInFilter = activeMonthIndices.some((mIdx) => {
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) return false
          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)
          if (classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) return false
          return true
        }) || activeMonthIndices.some((mIdx) => r.pembayaran[mIdx] === 1)
        if (!isActiveInFilter) continue

        const groupName = r.kelompok || "Tanpa Kelompok"
        const studentFee = r.biaya || 150000

        if (!groupMap.has(groupName)) {
          groupMap.set(groupName, { studentCount: 0, monthTotals: Array(12).fill(0), targetTotal: 0 })
        }
        const g = groupMap.get(groupName)!
        g.studentCount += 1

        r.pembayaran.forEach((paid: number, idx: number) => {
          if (paid === 1) {
            const paidAmount = r.nominalPembayaran?.[idx] || studentFee
            g.monthTotals[idx] += paidAmount
          }
        })

        activeMonthIndices.forEach((mIdx) => {
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) return

          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)
          if (classStatus.isCuti || classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) return

          const isPaid = r.pembayaran[mIdx] === 1
          const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0
          g.targetTotal += isPaid ? paidAmount : studentFee
        })
      }

      const rows = Array.from(groupMap.entries()).map(([groupName, gData]) => {
        const monthValues: Record<string, number> = {}
        let rowTotal = 0

        activeMonthIndices.forEach((mIdx) => {
          const mName = BULAN_OPT[mIdx].toLowerCase()
          const val = gData.monthTotals[mIdx]
          monthValues[mName] = val
          rowTotal += val
        })

        return {
          kelompok: groupName,
          kelas: kelasParam,
          siswa: gData.studentCount,
          target: gData.targetTotal,
          total: rowTotal,
          ...monthValues
        }
      })

      return {
        mode,
        bulan: bulanLabels,
        rows,
        kelas: kelasParam,
        kelompok: kelompokParam,
        tahun: targetYear
      }
    } else {
      const classMap = new Map<string, { studentCount: number; monthTotals: number[]; targetTotal: number }>()

      for (const r of rawRows) {
        const isActiveInFilter = activeMonthIndices.some((mIdx) => {
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) return false
          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)
          if (classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) return false
          return true
        }) || activeMonthIndices.some((mIdx) => r.pembayaran[mIdx] === 1)
        if (!isActiveInFilter) continue

        const className = r.kelas || "Tanpa Kelas"
        const studentFee = r.biaya || 150000

        if (!classMap.has(className)) {
          classMap.set(className, { studentCount: 0, monthTotals: Array(12).fill(0), targetTotal: 0 })
        }
        const c = classMap.get(className)!
        c.studentCount += 1

        r.pembayaran.forEach((paid: number, idx: number) => {
          if (paid === 1) {
            const paidAmount = r.nominalPembayaran?.[idx] || studentFee
            c.monthTotals[idx] += paidAmount
          }
        })

        activeMonthIndices.forEach((mIdx) => {
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, r.bulanMulaiSpp, targetYear, mIdx)) return

          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)
          if (classStatus.isCuti || classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) return

          const isPaid = r.pembayaran[mIdx] === 1
          const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0
          c.targetTotal += isPaid ? paidAmount : studentFee
        })
      }

      const rows = Array.from(classMap.entries()).map(([className, cData]) => {
        const monthValues: Record<string, number> = {}
        let rowTotal = 0

        activeMonthIndices.forEach((mIdx) => {
          const mName = BULAN_OPT[mIdx].toLowerCase()
          const val = cData.monthTotals[mIdx]
          monthValues[mName] = val
          rowTotal += val
        })

        return {
          kelas: className,
          siswa: cData.studentCount,
          target: cData.targetTotal,
          total: rowTotal,
          ...monthValues
        }
      })

      return {
        mode,
        bulan: bulanLabels,
        rows,
        kelas: kelasParam,
        kelompok: kelompokParam,
        tahun: targetYear
      }
    }
  }

  /**
   * Main entry point for getReportData.
   * If filters.tahun === "semua", it fetches all single-year reports (from 2024 to currentYear)
   * in parallel and mathematically merges them so that manual summation of individual year reports
   * ALWAYS perfectly equals the "semua" mode result!
   */
  static async getReportData(filters: {
    tahun?: number | "semua"
    bulanAwal?: string
    bulanAkhir?: string
    kelas?: string
    kelompok?: string
  }) {
    const currentYear = new Date().getFullYear()
    const targetYearParam = filters.tahun ?? currentYear
    const isAllYears = targetYearParam === "semua"

    if (!isAllYears) {
      const numericYear = typeof targetYearParam === "number" ? targetYearParam : parseInt(String(targetYearParam), 10) || currentYear
      return this.getReportDataSingleYear({
        tahun: numericYear,
        bulanAwal: filters.bulanAwal,
        bulanAkhir: filters.bulanAkhir,
        kelas: filters.kelas,
        kelompok: filters.kelompok
      })
    }

    // ALL-YEARS ACCUMULATIVE MODE
    const startYear = 2024
    const years: number[] = Array.from(
      { length: Math.max(1, currentYear - startYear + 1) },
      (_, i) => startYear + i
    )

    // Execute single-year calculations for every year in parallel for 100% exact mathematical parity!
    const yearReports = await Promise.all(
      years.map((y) =>
        this.getReportDataSingleYear({
          tahun: y,
          bulanAwal: "Jan",
          bulanAkhir: "Des",
          kelas: filters.kelas || "semua",
          kelompok: filters.kelompok || "semua"
        })
      )
    )

    const mode = yearReports[0]?.mode || "summary"
    const bulanLabels = BULAN_OPT

    if (mode === "detail") {
      const mergedMap = new Map<string, any>()

      for (const rep of yearReports) {
        for (const r of (rep.rows as any[])) {
          const key = r.nis
          if (!mergedMap.has(key)) {
            const initialMonthValues: Record<string, number> = {}
            BULAN_OPT.forEach((b) => { initialMonthValues[b.toLowerCase()] = 0 })
            mergedMap.set(key, {
              nis: r.nis,
              nama: r.nama,
              kelas: r.kelas,
              kelompok: r.kelompok,
              tanggalDaftar: r.tanggalDaftar,
              biaya: r.biaya,
              target: 0,
              total: 0,
              cutiMonths: [],
              inactiveMonths: [],
              ...initialMonthValues
            })
          }

          const merged = mergedMap.get(key)!
          merged.target += r.target || 0
          merged.total += r.total || 0

          BULAN_OPT.forEach((b) => {
            const mKey = b.toLowerCase()
            merged[mKey] = (merged[mKey] || 0) + (r[mKey] || 0)
          })

          if (Array.isArray(r.cutiMonths)) {
            for (const cm of r.cutiMonths) {
              if (!merged.cutiMonths.includes(cm)) merged.cutiMonths.push(cm)
            }
          }
          if (Array.isArray(r.inactiveMonths)) {
            for (const im of r.inactiveMonths) {
              if (!merged.inactiveMonths.includes(im)) merged.inactiveMonths.push(im)
            }
          }
        }
      }

      return {
        mode,
        bulan: bulanLabels,
        rows: Array.from(mergedMap.values()),
        kelas: filters.kelas || "semua",
        kelompok: filters.kelompok || "semua",
        tahun: "semua" as const
      }
    } else if (mode === "group_summary") {
      const mergedMap = new Map<string, any>()

      for (const rep of yearReports) {
        for (const r of (rep.rows as any[])) {
          const key = r.kelompok || "Tanpa Kelompok"
          if (!mergedMap.has(key)) {
            const initialMonthValues: Record<string, number> = {}
            BULAN_OPT.forEach((b) => { initialMonthValues[b.toLowerCase()] = 0 })
            mergedMap.set(key, {
              kelompok: key,
              kelas: filters.kelas || "semua",
              siswa: 0,
              target: 0,
              total: 0,
              ...initialMonthValues
            })
          }

          const merged = mergedMap.get(key)!
          merged.siswa = Math.max(merged.siswa, r.siswa || 0)
          merged.target += r.target || 0
          merged.total += r.total || 0

          BULAN_OPT.forEach((b) => {
            const mKey = b.toLowerCase()
            merged[mKey] = (merged[mKey] || 0) + (r[mKey] || 0)
          })
        }
      }

      return {
        mode,
        bulan: bulanLabels,
        rows: Array.from(mergedMap.values()),
        kelas: filters.kelas || "semua",
        kelompok: filters.kelompok || "semua",
        tahun: "semua" as const
      }
    } else {
      const mergedMap = new Map<string, any>()

      for (const rep of yearReports) {
        for (const r of (rep.rows as any[])) {
          const key = r.kelas || "Tanpa Kelas"
          if (!mergedMap.has(key)) {
            const initialMonthValues: Record<string, number> = {}
            BULAN_OPT.forEach((b) => { initialMonthValues[b.toLowerCase()] = 0 })
            mergedMap.set(key, {
              kelas: key,
              siswa: 0,
              target: 0,
              total: 0,
              ...initialMonthValues
            })
          }

          const merged = mergedMap.get(key)!
          merged.siswa = Math.max(merged.siswa, r.siswa || 0)
          merged.target += r.target || 0
          merged.total += r.total || 0

          BULAN_OPT.forEach((b) => {
            const mKey = b.toLowerCase()
            merged[mKey] = (merged[mKey] || 0) + (r[mKey] || 0)
          })
        }
      }

      return {
        mode,
        bulan: bulanLabels,
        rows: Array.from(mergedMap.values()),
        kelas: filters.kelas || "semua",
        kelompok: filters.kelompok || "semua",
        tahun: "semua" as const
      }
    }
  }
}
