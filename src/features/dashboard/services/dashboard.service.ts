import { prisma } from "@/lib/prisma"
import { getMonthIndex, INDO_MONTHS_SHORT } from "@/utils/date-utils"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"
import { getEffectiveSppStartParts } from "@/utils/spp-start-utils"
import { computeMonthlyGraduationDropoutStats } from "../utils/retention-stats"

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

    // 2. Fetch all required queries in parallel to drastically increase API speed
    const [
      allSiswa,
      allValidatedPays,
      pendaftarList,
      verifikasiSppCount,
      unassignedRegistrants,
      periodes,
      rawPendaftarTerbaru,
      allRegistrantsForAttribution
    ] = await Promise.all([
      // allSiswa
      prisma.siswa.findMany({
        include: {
          siswaKelas: {
            include: {
              kelas: true
            }
          },
          siswaKelompok: {
            include: {
              kelompok: true
            }
          },
          riwayatKelas: {
            include: {
              kelas: true
            }
          },
          riwayatStudi: {
            orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
          }
        }
      }),
      // allValidatedPays
      prisma.pembayaran.findMany({
        where: {
          status: "Tervalidasi"
        },
        select: {
          nis: true,
          detailPembayaran: {
            select: {
              tahun: true,
              bulan: true,
              nominal: true
            }
          }
        }
      }),
      // pendaftarList for status counting
      prisma.pendaftarDinamis.findMany({
        where: {
          status: {
            in: ["Menunggu_Pembayaran", "Menunggu_Verifikasi", "Revisi_Diperlukan"]
          }
        },
        select: {
          createdAt: true,
          submittedAt: true
        }
      }),
      // verifikasiSppCount
      prisma.pembayaran.count({
        where: {
          status: "Menunggu"
        }
      }),
      // unassignedRegistrants
      prisma.pendaftarDinamis.findMany({
        where: {
          status: { not: "Siswa_Aktif" },
          akunGenerated: false
        },
        select: {
          kelasId: true,
          kelas: {
            select: {
              nama: true
            }
          }
        }
      }),
      // periodes
      prisma.periodePendaftaran.findMany({
        orderBy: { tanggalMulai: "asc" },
        select: {
          id: true,
          nama: true,
          tanggalMulai: true,
          createdAt: true,
          pendaftarDinamis: {
            select: { id: true }
          }
        }
      }),
      // rawPendaftarTerbaru
      prisma.pendaftarDinamis.findMany({
        where: {
          status: { not: "Siswa_Aktif" }
        },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          status: true,
          submittedAt: true,
          createdAt: true,
          formData: true,
          utmSource: true,
          kelas: {
            select: {
              nama: true
            }
          }
        }
      }),
      // allRegistrantsForAttribution
      prisma.pendaftarDinamis.findMany({
        select: {
          utmSource: true,
          fbclid: true
        }
      })
    ])

    // Build O(1) lookup set for all validated payments across all years
    const paidSetAllYears = new Set<string>()
    const paidNominalMap = new Map<string, number>()

    for (const p of allValidatedPays) {
      for (const dp of p.detailPembayaran) {
        const mIdx = getMonthIndex(dp.bulan) - 1
        const key = `${p.nis}-${dp.tahun}-${mIdx}`
        paidSetAllYears.add(key)
        paidNominalMap.set(key, dp.nominal)
      }
    }

    // Filter students who are active in the target period
    const activeSiswaInPeriod = allSiswa.filter((s) =>
      activeMonthIndices.some((mIdx) => {
        const st = getStudentClassStatusInMonth(s, targetYear, mIdx)
        return st.isActive
      })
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

    // Calculate Target SPP & Pemasukan SPP dynamically per student per month
    let targetSppTotal = 0
    let pemasukanTotal = 0

    const categoryData: Record<string, { target: number; paid: number; unpaidStudents: number }> = {
      tahsin: { target: 0, paid: 0, unpaidStudents: 0 },
      lanjutan: { target: 0, paid: 0, unpaidStudents: 0 },
      tahfidz: { target: 0, paid: 0, unpaidStudents: 0 }
    }

    for (const s of allSiswa) {
      const kObj = s.siswaKelas[0]?.kelas
      const kName = (kObj?.nama || "").toLowerCase()
      const fee = kObj?.biaya ?? 150000

      const catKey = kName.includes("tahfidz") ? "tahfidz" : kName.includes("lanjutan") ? "lanjutan" : "tahsin"

      let activeMonthsForStudentCount = 0
      let paidMonthsForStudentCount = 0

      for (const mIdx of activeMonthIndices) {
        const st = getStudentClassStatusInMonth(s, targetYear, mIdx)
        if (st.isActive) {
          activeMonthsForStudentCount++
          const key = `${s.nis}-${targetYear}-${mIdx}`
          const isPaid = paidSetAllYears.has(key)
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

    // Compute Sudah Bayar vs Belum Bayar for active students in target period
    let sudahBayarCount = 0
    let belumBayarCount = 0

    for (const s of allSiswa) {
      let activeInPeriod = false
      let allActivePaid = true

      for (const mIdx of activeMonthIndices) {
        const st = getStudentClassStatusInMonth(s, targetYear, mIdx)
        if (st.isActive) {
          activeInPeriod = true
          if (!paidSetAllYears.has(`${s.nis}-${targetYear}-${mIdx}`)) {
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

    // Siswa Baru count in target period
    let siswaBaruCount = 0
    for (const s of allSiswa) {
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

    // New registrations count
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

    // 12-month rekap (for chart)
    const rekap: { bulan: string; nominal: number }[] = []
    for (let bIdx = 0; bIdx < 12; bIdx++) {
      const bName = INDO_MONTHS_SHORT[bIdx]
      let total = 0

      for (const s of allSiswa) {
        const key = `${s.nis}-${targetYear}-${bIdx}`
        const st = getStudentClassStatusInMonth(s, targetYear, bIdx)
        if (st.isActive && paidSetAllYears.has(key)) {
          const kObj = s.siswaKelas[0]?.kelas
          const fee = kObj?.biaya ?? 150000
          total += paidNominalMap.get(key) || fee
        }
      }
      rekap.push({ bulan: bName, nominal: total })
    }

    // Arrears (tunggakan) - Up to current real-time date using O(1) set lookup
    const cy = currentYear
    const cmIdx = currentMonthIdx
    const tunggakanList: any[] = []

    for (const s of allSiswa) {
      const startParts = getEffectiveSppStartParts(s.tanggalDaftar, s.bulanMulaiSpp)
      const ry = startParts ? startParts.year : targetYear
      const rmIdx = startParts ? startParts.month - 1 : 0

      const unpaidMonths: string[] = []
      let curY = ry
      let curM = rmIdx
      while (curY < cy || (curY === cy && curM <= cmIdx)) {
        const st = getStudentClassStatusInMonth(s, curY, curM)
        if (st.isActive) {
          const isPaid = paidSetAllYears.has(`${s.nis}-${curY}-${curM}`)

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
        const kelompokNama = s.siswaKelompok?.[0]?.kelompok?.nama || ""
        const fee = kObj?.biaya ?? 150000
        tunggakanList.push({
          nis: s.nis,
          nama: s.nama,
          kelas: kName,
          kelompok: kelompokNama,
          tunggakan_count: unpaidMonths.length,
          nominal: unpaidMonths.length * fee,
          whatsapp: s.whatsapp,
          bulan_detail: unpaidMonths
        })
      }
    }

    tunggakanList.sort((a, b) => b.nominal - a.nominal)

    // Admin Specific: Unassigned registrants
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

    // Admin Specific: Registration chart data per period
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

    // Admin Specific: Monthly Graduation (Lulus) & Dropout (Keluar) by effective event date in targetYear
    const rekapKelulusanPeriode = computeMonthlyGraduationDropoutStats(allSiswa, targetYear, now)

    // Admin Specific: 10 Newest registrants
    const pendaftarTerbaruList = rawPendaftarTerbaru.map((p) => {
      const fData = (p.formData as any) || {}
      const namaPendaftar = fData.nama || fData.namaLengkap || fData.nama_lengkap || `Pendaftar ${p.id}`
      return {
        id: p.id,
        nama: namaPendaftar,
        status: p.status,
        tanggalDaftar: (p.submittedAt || p.createdAt).toISOString(),
        kelasNama: p.kelas?.nama || "Semua Kelas",
        submittedAt: (p.submittedAt || p.createdAt).toISOString(),
        utmSource: p.utmSource || null,
      }
    })

    // Admin Specific: Marketing Traffic Attribution Summary
    let countMetaAds = 0
    let countInstagram = 0
    let countWhatsApp = 0
    let countGoogle = 0
    let countOrganik = 0

    for (const r of allRegistrantsForAttribution) {
      const src = (r.utmSource || "").toLowerCase()
      if (src.includes("meta") || src.includes("facebook") || src.includes("fb") || r.fbclid) {
        countMetaAds++
      } else if (src.includes("instagram") || src.includes("ig")) {
        countInstagram++
      } else if (src.includes("whatsapp") || src.includes("wa")) {
        countWhatsApp++
      } else if (src.includes("google")) {
        countGoogle++
      } else {
        countOrganik++
      }
    }

    const totalAttribution = allRegistrantsForAttribution.length || 1

    const marketingAttribution = [
      { name: "Meta Ads", count: countMetaAds, percentage: Math.round((countMetaAds / totalAttribution) * 100), color: "#3b82f6" },
      { name: "Instagram Bio", count: countInstagram, percentage: Math.round((countInstagram / totalAttribution) * 100), color: "#ec4899" },
      { name: "WhatsApp", count: countWhatsApp, percentage: Math.round((countWhatsApp / totalAttribution) * 100), color: "#22c55e" },
      { name: "Google Search", count: countGoogle, percentage: Math.round((countGoogle / totalAttribution) * 100), color: "#eab308" },
      { name: "Organik / Langsung", count: countOrganik, percentage: Math.round((countOrganik / totalAttribution) * 100), color: "#64748b" },
    ]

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
      rekapKelulusanPeriode,
      pendaftarTerbaruList,
      marketingAttribution,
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

