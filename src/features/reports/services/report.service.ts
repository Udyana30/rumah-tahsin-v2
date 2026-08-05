import { PaymentService } from "@/features/payment/services/payment.service"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"

const BULAN_OPT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

/**
 * Determines whether a student is enrolled (registered) for SPP in a given month.
 * A student is enrolled if their registration date is on or before the target month.
 */
function isStudentEnrolledInMonth(
  tanggalDaftarInput: Date | string | null | undefined,
  targetYear: number,
  monthIndex: number
): boolean {
  if (!tanggalDaftarInput) return true
  const d = new Date(tanggalDaftarInput)
  if (isNaN(d.getTime())) return true

  const regYear = d.getFullYear()
  const regMonth = d.getMonth()

  if (regYear < targetYear) return true
  if (regYear > targetYear) return false
  return monthIndex >= regMonth
}

export class ReportService {
  static async getReportData(filters: {
    tahun?: number
    bulanAwal?: string
    bulanAkhir?: string
    kelas?: string
    kelompok?: string
  }) {
    const currentYear = new Date().getFullYear()
    const targetYear = filters.tahun || currentYear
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
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) return false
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

          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) {
            return // Before registration — skip target
          }

          const classStatus = getStudentClassStatusInMonth(r, targetYear, mIdx, r.kelas)

          if (classStatus.isCuti) {
            cutiMonths.push(mName)
            // Cuti months: exempt from target, not counted
          } else if (classStatus.isLulusSystem || classStatus.isKeluarSystem || classStatus.isGraduatedFromClass) {
            inactiveMonths.push(mName)
            // Lulus/Keluar: not counted in target after this point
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
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) return false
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
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) return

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
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) return false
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
          if (!isStudentEnrolledInMonth(r.tanggalDaftar, targetYear, mIdx)) return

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
}
