import { PaymentService } from "@/features/payment/services/payment.service"

const BULAN_OPT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

/**
 * Determines whether a student is active/enrolled for SPP obligation in a given month.
 * A student is active if their registration year is before targetYear,
 * or if they registered in targetYear on or before monthIndex.
 */
function isStudentActiveInMonth(
  tanggalDaftarInput: Date | string | null | undefined,
  targetYear: number,
  monthIndex: number
): boolean {
  if (!tanggalDaftarInput) return true
  const d = new Date(tanggalDaftarInput)
  if (isNaN(d.getTime())) return true

  const regYear = d.getFullYear()
  const regMonth = d.getMonth() // 0 = Jan, 1 = Feb, ..., 11 = Des

  if (regYear < targetYear) {
    return true
  }
  if (regYear > targetYear) {
    return false
  }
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

    // 1. Calculate active month slice
    const idxAwal = Math.max(0, BULAN_OPT.indexOf(bulanAwal))
    const idxAkhir = BULAN_OPT.indexOf(bulanAkhir) !== -1 ? BULAN_OPT.indexOf(bulanAkhir) : 11
    const activeMonthIndices: number[] = []
    const bulanLabels: string[] = []

    for (let i = Math.min(idxAwal, idxAkhir); i <= Math.max(idxAwal, idxAkhir); i++) {
      activeMonthIndices.push(i)
      bulanLabels.push(BULAN_OPT[i])
    }

    // 2. Determine mode
    let mode: "summary" | "group_summary" | "detail" = "summary"
    if (kelasParam !== "semua" && kelompokParam === "semua") {
      mode = "group_summary"
    } else if (kelasParam !== "semua" && kelompokParam !== "semua") {
      mode = "detail"
    }

    // 3. Fetch raw payments & student rows via PaymentService
    const rawRows = await PaymentService.pembayaranPerKelas(kelasParam, targetYear, kelompokParam)

    if (mode === "detail") {
      // Filter students who were active in at least one month of the selected filter range
      const activeRawRows = rawRows.filter((r: any) =>
        activeMonthIndices.some((mIdx) =>
          isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || r.pembayaran[mIdx] === 1
        )
      )

      // Per student rows
      const rows = activeRawRows.map((r: any) => {
        const monthValues: Record<string, number> = {}
        let rowTotal = 0
        let studentTarget = 0
        const studentFee = r.biaya || 150000

        activeMonthIndices.forEach((mIdx) => {
          const mName = BULAN_OPT[mIdx].toLowerCase()
          const isPaid = r.pembayaran[mIdx] === 1
          const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0
          monthValues[mName] = paidAmount
          rowTotal += paidAmount

          if (isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || isPaid) {
            // For paid months, target contribution matches historical paid amount.
            // For unpaid months, target contribution matches active class fee.
            studentTarget += isPaid ? paidAmount : studentFee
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
      // Group summary within a specific class
      const groupMap = new Map<string, { studentCount: number; monthTotals: number[]; targetTotal: number }>()

      for (const r of rawRows) {
        const isActiveInFilter = activeMonthIndices.some((mIdx) =>
          isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || r.pembayaran[mIdx] === 1
        )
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
          if (isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || r.pembayaran[mIdx] === 1) {
            const isPaid = r.pembayaran[mIdx] === 1
            const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0
            g.targetTotal += isPaid ? paidAmount : studentFee
          }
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
      // Overall class summary mode
      const classMap = new Map<string, { studentCount: number; monthTotals: number[]; targetTotal: number }>()

      for (const r of rawRows) {
        const isActiveInFilter = activeMonthIndices.some((mIdx) =>
          isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || r.pembayaran[mIdx] === 1
        )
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
          if (isStudentActiveInMonth(r.tanggalDaftar, targetYear, mIdx) || r.pembayaran[mIdx] === 1) {
            const isPaid = r.pembayaran[mIdx] === 1
            const paidAmount = isPaid ? (r.nominalPembayaran?.[mIdx] || studentFee) : 0
            c.targetTotal += isPaid ? paidAmount : studentFee
          }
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
