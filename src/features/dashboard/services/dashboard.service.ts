import { prisma } from "@/lib/prisma"
import { getMonthIndex, INDO_MONTHS_SHORT } from "@/utils/date-utils"

/**
 * Determines whether a student is active/enrolled for SPP obligation in a given month.
 * targetYear: year number (e.g. 2026)
 * monthIndex: 0-indexed month (0 = Jan, 1 = Feb, ..., 11 = Des)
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

export class DashboardService {
  private static getMonthIndex(bulanStr: string): number {
    return getMonthIndex(bulanStr)
  }

  static async getStats(tahun?: number, bulan?: string) {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonthIdx = now.getMonth() // 0-indexed (e.g. 7 for August)

    const targetYear = tahun || currentYear
    const targetMonth = bulan || "semua"

    // 1. Determine active month indices for target period (0-indexed: 0..11)
    let activeMonthIndices: number[] = []

    if (targetMonth === "semua") {
      const maxMonthIdx = targetYear >= currentYear ? Math.min(currentMonthIdx, 11) : 11
      activeMonthIndices = Array.from({ length: maxMonthIdx + 1 }, (_, i) => i)
    } else {
      const mIdx = getMonthIndex(targetMonth) - 1 // 0-indexed (0..11)
      activeMonthIndices = [mIdx]
    }

    // 2. Fetch all active students and filter those active within target period
    const allActiveSiswa = await prisma.siswa.findMany({
      where: { status: "Aktif" },
      include: {
        siswaKelas: {
          include: {
            kelas: true
          }
        }
      }
    })

    const activeSiswaInPeriod = allActiveSiswa.filter((s) =>
      activeMonthIndices.some((mIdx) => isStudentActiveInMonth(s.tanggalDaftar, targetYear, mIdx))
    )

    const totalSiswaCount = activeSiswaInPeriod.length

    // Program breakdown for active students in period
    const breakdown = { tahsin: 0, lanjutan: 0, tahfidz: 0 }
    for (const s of activeSiswaInPeriod) {
      const kName = (s.siswaKelas[0]?.kelas.nama || "").toLowerCase()
      if (kName.includes("tahfidz")) {
        breakdown.tahfidz++
      } else if (kName.includes("lanjutan")) {
        breakdown.lanjutan++
      } else {
        breakdown.tahsin++
      }
    }

    // 3. Fetch all validated payments for target year
    const pays = await prisma.pembayaran.findMany({
      where: {
        status: "Tervalidasi",
        detailPembayaran: {
          some: {
            tahun: targetYear
          }
        }
      },
      include: {
        detailPembayaran: true
      }
    })

    // Map validated paid month indices to their actual paid nominal
    const paidNominalMap = new Map<string, number>()
    const paidSet = new Set<string>()
    for (const p of pays) {
      for (const dp of p.detailPembayaran) {
        if (dp.tahun === targetYear) {
          const mIdx = getMonthIndex(dp.bulan) - 1
          const key = `${p.nis}-${mIdx}`
          paidSet.add(key)
          paidNominalMap.set(key, dp.nominal)
        }
      }
    }

    // 4. Calculate Target SPP & Pemasukan SPP dynamically per active student per month
    let targetSppTotal = 0
    let pemasukanTotal = 0

    const categoryData: Record<string, { target: number; paid: number; unpaidStudents: number }> = {
      tahsin: { target: 0, paid: 0, unpaidStudents: 0 },
      lanjutan: { target: 0, paid: 0, unpaidStudents: 0 },
      tahfidz: { target: 0, paid: 0, unpaidStudents: 0 }
    }

    for (const s of allActiveSiswa) {
      const kObj = s.siswaKelas[0]?.kelas
      const kName = (kObj?.nama || "").toLowerCase()
      const fee = kObj?.biaya ?? 150000

      const catKey = kName.includes("tahfidz") ? "tahfidz" : kName.includes("lanjutan") ? "lanjutan" : "tahsin"

      let activeMonthsForStudentCount = 0
      let paidMonthsForStudentCount = 0

      for (const mIdx of activeMonthIndices) {
        if (isStudentActiveInMonth(s.tanggalDaftar, targetYear, mIdx)) {
          activeMonthsForStudentCount++
          const key = `${s.nis}-${mIdx}`
          const isPaid = paidSet.has(key)
          const paidAmount = isPaid ? (paidNominalMap.get(key) || fee) : 0
          const targetContrib = isPaid ? paidAmount : fee

          targetSppTotal += targetContrib
          categoryData[catKey].target += targetContrib

          if (isPaid) {
            pemasukanTotal += paidAmount
            categoryData[catKey].paid += paidAmount
            paidMonthsForStudentCount++
          }
        }
      }

      if (activeMonthsForStudentCount > 0 && paidMonthsForStudentCount < activeMonthsForStudentCount) {
        categoryData[catKey].unpaidStudents++
      }
    }

    const persentase = targetSppTotal > 0 ? parseFloat(((pemasukanTotal / targetSppTotal) * 100).toFixed(1)) : 0

    // 5. Compute Sudah Bayar vs Belum Bayar for active students in target period
    let sudahBayarCount = 0
    let belumBayarCount = 0

    for (const s of allActiveSiswa) {
      let activeInPeriod = false
      let allActivePaid = true

      for (const mIdx of activeMonthIndices) {
        if (isStudentActiveInMonth(s.tanggalDaftar, targetYear, mIdx)) {
          activeInPeriod = true
          if (!paidSet.has(`${s.nis}-${mIdx}`)) {
            allActivePaid = false
            break
          }
        }
      }

      if (activeInPeriod) {
        if (allActivePaid) {
          sudahBayarCount++
        } else {
          belumBayarCount++
        }
      }
    }

    // Category status breakdown
    const categoryStatus = [
      {
        label: "Tahsin",
        percentage: categoryData.tahsin.target > 0
          ? Math.min(Math.round((categoryData.tahsin.paid / categoryData.tahsin.target) * 100), 100)
          : 100,
        is100: categoryData.tahsin.unpaidStudents === 0 || (categoryData.tahsin.target > 0 && categoryData.tahsin.paid >= categoryData.tahsin.target)
      },
      {
        label: "Lanjutan",
        percentage: categoryData.lanjutan.target > 0
          ? Math.min(Math.round((categoryData.lanjutan.paid / categoryData.lanjutan.target) * 100), 100)
          : 100,
        is100: categoryData.lanjutan.unpaidStudents === 0 || (categoryData.lanjutan.target > 0 && categoryData.lanjutan.paid >= categoryData.lanjutan.target)
      },
      {
        label: "Tahfidz",
        percentage: categoryData.tahfidz.target > 0
          ? Math.min(Math.round((categoryData.tahfidz.paid / categoryData.tahfidz.target) * 100), 100)
          : 100,
        is100: categoryData.tahfidz.unpaidStudents === 0 || (categoryData.tahfidz.target > 0 && categoryData.tahfidz.paid >= categoryData.tahfidz.target)
      }
    ]

    // 6. Siswa Baru count in target period
    let siswaBaruCount = 0
    for (const s of allActiveSiswa) {
      if (s.tanggalDaftar) {
        const d = new Date(s.tanggalDaftar)
        if (!isNaN(d.getTime()) && d.getFullYear() === targetYear) {
          const mIdx = d.getMonth()
          if (activeMonthIndices.includes(mIdx)) {
            siswaBaruCount++
          }
        }
      }
    }

    // 7. New registrations count
    const pendaftarList = await prisma.pendaftarDinamis.findMany({
      where: {
        status: {
          in: ["Menunggu_Pembayaran", "Menunggu_Verifikasi", "Revisi_Diperlukan"]
        }
      }
    })

    let pendaftarBaruCount = 0
    for (const p of pendaftarList) {
      const date = p.submittedAt || p.createdAt
      if (date) {
        const d = new Date(date)
        if (!isNaN(d.getTime()) && d.getFullYear() === targetYear) {
          const mIdx = d.getMonth()
          if (activeMonthIndices.includes(mIdx)) {
            pendaftarBaruCount++
          }
        }
      }
    }

    // 8. 12-month rekap (for chart)
    const rekap: { bulan: string; nominal: number }[] = []
    for (let bIdx = 0; bIdx < 12; bIdx++) {
      const bName = INDO_MONTHS_SHORT[bIdx]
      let total = 0

      for (const s of allActiveSiswa) {
        const key = `${s.nis}-${bIdx}`
        if (isStudentActiveInMonth(s.tanggalDaftar, targetYear, bIdx) && paidSet.has(key)) {
          const kObj = s.siswaKelas[0]?.kelas
          const fee = kObj?.biaya ?? 150000
          total += paidNominalMap.get(key) || fee
        }
      }
      rekap.push({ bulan: bName, nominal: total })
    }

    // 9. Arrears (tunggakan) - Up to current real-time date
    const cy = currentYear
    const cmIdx = currentMonthIdx
    const tunggakanList: any[] = []

    for (const s of allActiveSiswa) {
      const regDate = s.tanggalDaftar ? new Date(s.tanggalDaftar) : new Date(targetYear, 0, 1)
      const ry = isNaN(regDate.getTime()) ? targetYear : regDate.getFullYear()
      const rmIdx = isNaN(regDate.getTime()) ? 0 : regDate.getMonth()

      const unpaidMonths: string[] = []
      let curY = ry
      let curM = rmIdx
      while (curY < cy || (curY === cy && curM <= cmIdx)) {
        if (isStudentActiveInMonth(s.tanggalDaftar, curY, curM)) {
          const isPaid = pays.some(
            (p) =>
              p.nis === s.nis &&
              p.detailPembayaran.some(
                (dp) => dp.tahun === curY && (getMonthIndex(dp.bulan) - 1) === curM
              )
          )

          if (!isPaid) {
            unpaidMonths.push(`${INDO_MONTHS_SHORT[curM]} ${curY}`)
          }
        }

        curM++
        if (curM > 11) {
          curM = 0
          curY++
        }
      }

      if (unpaidMonths.length > 0) {
        const kObj = s.siswaKelas[0]?.kelas
        const kName = kObj?.nama || ""
        const fee = kObj?.biaya ?? 150000
        tunggakanList.push({
          nis: s.nis,
          nama: s.nama,
          kelas: kName,
          tunggakan_count: unpaidMonths.length,
          nominal: unpaidMonths.length * fee,
          whatsapp: s.whatsapp,
          bulan_detail: unpaidMonths
        })
      }
    }

    tunggakanList.sort((a, b) => b.nominal - a.nominal)

    // 10. SPP payments pending verification count
    const verifikasiSppCount = await prisma.pembayaran.count({
      where: {
        status: "Menunggu"
      }
    })

    // 11. Admin Specific: Unassigned registrants (Belum terdaftar / belum dikelompokkan menjadi siswa aktif)
    const unassignedRegistrants = await prisma.pendaftarDinamis.findMany({
      where: {
        status: { not: "Siswa_Aktif" },
        akunGenerated: false
      },
      include: {
        kelas: true
      }
    })

    const pendaftarBelumKelompokTotal = unassignedRegistrants.length
    const classCountMap: Record<string, { kelasId: string; kelasNama: string; count: number }> = {}
    for (const p of unassignedRegistrants) {
      const kId = p.kelasId || "unassigned"
      const kNama = p.kelas?.nama || "Tanpa Kelas"
      if (!classCountMap[kId]) {
        classCountMap[kId] = { kelasId: kId, kelasNama: kNama, count: 0 }
      }
      classCountMap[kId].count++
    }
    const pendaftarBelumKelompokClasses = Object.values(classCountMap)

    // 12. Admin Specific: Registration chart data per period
    const periodes = await prisma.periodePendaftaran.findMany({
      orderBy: { tanggalMulai: "asc" },
      include: {
        pendaftarDinamis: {
          select: { id: true }
        }
      }
    })

    const formatDDMM = (dVal: Date | null | undefined): string => {
      if (!dVal) return "--/--"
      const d = new Date(dVal)
      if (isNaN(d.getTime())) return "--/--"
      const day = String(d.getDate()).padStart(2, "0")
      const month = String(d.getMonth() + 1).padStart(2, "0")
      return `${day}/${month}`
    }

    const rekapPendaftaranPeriode = periodes.map((p, idx, arr) => {
      const count = p.pendaftarDinamis.length
      const prevCount = idx > 0 ? arr[idx - 1].pendaftarDinamis.length : 0
      const trendPercent =
        idx === 0
          ? 0
          : prevCount === 0
          ? (count > 0 ? 100 : 0)
          : Math.round(((count - prevCount) / prevCount) * 100)

      return {
        periodeId: p.id,
        periodeNama: p.nama,
        tanggalMulaiFormatted: formatDDMM(p.tanggalMulai || p.createdAt),
        totalPendaftar: count,
        trendPercent
      }
    })

    // 13. Admin Specific: 5 Newest registrants (excluding Siswa_Aktif)
    const rawPendaftarTerbaru = await prisma.pendaftarDinamis.findMany({
      where: {
        status: { not: "Siswa_Aktif" }
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        kelas: true
      }
    })

    const pendaftarTerbaruList = rawPendaftarTerbaru.map((p) => {
      const fData = (p.formData as any) || {}
      const namaPendaftar = fData.nama || fData.namaLengkap || fData.nama_lengkap || `Pendaftar ${p.id}`
      return {
        id: p.id,
        nama: namaPendaftar,
        status: p.status,
        tanggalDaftar: (p.submittedAt || p.createdAt).toISOString(),
        kelasNama: p.kelas?.nama || "Semua Kelas",
        submittedAt: (p.submittedAt || p.createdAt).toISOString()
      }
    })

    return {
      totalSiswa: totalSiswaCount,
      siswaBaru: siswaBaruCount,
      breakdown,
      pemasukanSPP: pemasukanTotal,
      targetSPP: targetSppTotal,
      persentaseSPP: persentase,
      sudahBayar: sudahBayarCount,
      belumBayar: belumBayarCount,
      categoryStatus,
      pendaftarBaru: pendaftarBaruCount,
      pendaftarBelumKelompokTotal,
      pendaftarBelumKelompokClasses,
      rekapPendaftaranPeriode,
      pendaftarTerbaruList,
      verifikasiSPP: verifikasiSppCount,
      rekapKeuangan: rekap,
      statusSPP: [
        { name: "Sudah Bayar", value: sudahBayarCount, color: "#4CAF50" },
        { name: "Belum Bayar", value: belumBayarCount, color: "#E5E7EB" }
      ],
      tunggakan: tunggakanList.slice(0, 10)
    }
  }
}
