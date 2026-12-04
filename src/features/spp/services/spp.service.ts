import { prisma } from "@/lib/prisma"
import { NotificationService } from "@/services/notification.service"
import { APP_TIMEZONE, INDO_MONTHS_LONG, getYearInTimeZone, parseMonthStr } from "@/utils/date-utils"
import type { StatusSiswa } from "@prisma/client"

const PORTAL_SPP_VISIBLE_STATUSES: StatusSiswa[] = ["Aktif", "Cuti", "Lulus"]
import {
  PublicClassOption,
  PublicStudentSearchResult,
  StudentPaymentStatusResponse,
  PublicBankAccount,
  SubmitSppPaymentPayload,
  SubmitSppPaymentResponse
} from "../types/spp.types"

export class SppService {
  /**
   * Fetches all active classes and their study groups for public dropdowns.
   */
  static async getPublicClasses(onlyRegistrationActive: boolean = false): Promise<PublicClassOption[]> {
    const classes = await prisma.kelas.findMany({
      ...(onlyRegistrationActive ? { where: { aktif: true } } : {}),
      include: {
        kelompok: {
          include: {
            _count: {
              select: {
                siswaKelompok: {
                  where: {
                    siswa: { status: { in: PORTAL_SPP_VISIBLE_STATUSES } }
                  }
                }
              }
            }
          },
          orderBy: { nama: "asc" }
        }
      },
      orderBy: { nama: "asc" }
    })

    return classes.map((c) => ({
      id: c.id,
      nama: c.nama,
      slug: c.slug,
      biaya: c.biaya,
      kelompok: c.kelompok.map((g) => ({
        id: g.id,
        nama: g.nama,
        jadwal: typeof g.jadwal === "string" ? g.jadwal : Array.isArray(g.jadwal) ? g.jadwal.join(", ") : null,
        jumlahSiswa: g._count?.siswaKelompok ?? 0
      }))
    }))
  }

  /**
   * Searches active students in a specific class and study group.
   * Efficient: Only executes query when both kelasId and kelompokId are selected!
   */
  static async searchStudents(params: {
    kelasId: string
    kelompokId: string
    query?: string
  }): Promise<PublicStudentSearchResult[]> {
    const { kelasId, kelompokId, query } = params

    if (!kelasId || !kelompokId) {
      return []
    }

    const whereCondition: any = {
      status: { in: PORTAL_SPP_VISIBLE_STATUSES },
      siswaKelas: {
        some: { kelasId }
      },
      siswaKelompok: {
        some: { kelompokId }
      }
    }

    if (query && query.trim() !== "") {
      const q = query.trim()
      whereCondition.OR = [
        { nama: { contains: q, mode: "insensitive" } },
        { nis: { contains: q, mode: "insensitive" } }
      ]
    }

    const students = await prisma.siswa.findMany({
      where: whereCondition,
      include: {
        siswaKelas: { include: { kelas: true } },
        siswaKelompok: { include: { kelompok: true } },
        periode: true,
        riwayatKelas: {
          include: { kelas: true },
          orderBy: { tanggalMulai: "asc" }
        },
        riwayatStudi: {
          orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
        }
      },
      orderBy: { nama: "asc" },
      take: 100
    })

    return students.map((s) => ({
      nis: s.nis,
      nama: s.nama,
      kelas: s.siswaKelas[0]?.kelas?.nama || "Tanpa Kelas",
      kelompok: s.siswaKelompok[0]?.kelompok?.nama || "Tanpa Kelompok",
      biaya: s.siswaKelas[0]?.kelas?.biaya || 150000,
      tanggalDaftar: s.tanggalDaftar ? s.tanggalDaftar.toISOString().split("T")[0] : null,
      bulanMulaiSpp: s.bulanMulaiSpp ? s.bulanMulaiSpp.toISOString().split("T")[0] : null,
      whatsapp: s.whatsapp,
      status: s.status,
      periode: s.periode?.nama || null,
      riwayatStudi: s.riwayatStudi,
      riwayatKelas: s.riwayatKelas
    }))
  }

  /**
   * Fetches payment history and status details for a specific student.
   */
  static async getStudentPaymentStatus(nis: string): Promise<StudentPaymentStatusResponse | null> {
    const student = await prisma.siswa.findUnique({
      where: { nis },
      include: {
        siswaKelas: { include: { kelas: true } },
        siswaKelompok: { include: { kelompok: true } },
        riwayatKelas: {
          include: { kelas: true },
          orderBy: { tanggalMulai: "asc" }
        },
        riwayatStudi: {
          orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
        }
      }
    })

    if (!student) return null

    const rawPayments = await prisma.pembayaran.findMany({
      where: { nis },
      include: {
        detailPembayaran: true
      },
      orderBy: { createdAt: "desc" }
    })

    const payments = rawPayments.map((p) => {
      const bulanArr = p.detailPembayaran.map((d) => `${d.bulan} ${d.tahun}`)
      return {
        id: p.id,
        total: p.total,
        keterangan: p.keterangan,
        catatan: p.catatan,
        tanggal: p.tanggal.toISOString(),
        buktiPath: p.buktiPath,
        pengirim: p.pengirim,
        status: p.status as "Menunggu" | "Tervalidasi" | "Ditolak",
        bulan: bulanArr,
        detailPembayaran: p.detailPembayaran.map((d) => ({
          id: d.id,
          pembayaranId: d.pembayaranId,
          item: d.item,
          bulan: d.bulan,
          tahun: d.tahun,
          nominal: d.nominal
        }))
      }
    })

    const now = new Date()

    return {
      nis: student.nis,
      nama: student.nama,
      kelas: student.siswaKelas[0]?.kelas?.nama || "Tanpa Kelas",
      kelompok: student.siswaKelompok[0]?.kelompok?.nama || "Tanpa Kelompok",
      biaya: student.siswaKelas[0]?.kelas?.biaya || 150000,
      tanggalDaftar: student.tanggalDaftar ? student.tanggalDaftar.toISOString().split("T")[0] : null,
      bulanMulaiSpp: student.bulanMulaiSpp ? student.bulanMulaiSpp.toISOString().split("T")[0] : null,
      status: student.status,
      riwayatStudi: student.riwayatStudi,
      riwayatKelas: student.riwayatKelas,
      serverNow: now.toISOString(),
      serverYear: getYearInTimeZone(now, APP_TIMEZONE),
      payments
    }
  }

  /**
   * Fetches active bank account details.
   */
  static async getPublicRekening(): Promise<PublicBankAccount[]> {
    const accounts = await prisma.settingsRekening.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" }
    })

    return accounts.map((a) => ({
      id: a.id,
      bank: a.bank,
      noRekening: a.noRekening,
      atasNama: a.atasNama,
      type: a.type,
      imageUrl: a.imageUrl,
      color: a.color,
      isActive: a.isActive
    }))
  }

  /**
   * Fetches public WhatsApp configuration.
   */
  static async getPublicWhatsAppConfig() {
    const config = await prisma.settingsWhatsApp.findUnique({
      where: { id: "whatsapp_config" }
    })
    const phone = config?.adminPhone || ""
    return {
      adminPhone: phone,
      admin_phone: phone
    }
  }

  /**
   * Submits a public SPP payment transaction.
   */
  static async submitPublicPayment(payload: SubmitSppPaymentPayload): Promise<SubmitSppPaymentResponse> {
    const { nis, bulan, total, buktiPath, pengirim, catatan } = payload

    const numericTotal = Number(total)
    if (!Number.isFinite(numericTotal) || numericTotal <= 0) {
      throw new Error("Total nominal pembayaran tidak valid")
    }

    const serverFallbackYear = getYearInTimeZone(new Date(), APP_TIMEZONE)
    const normalizedMonths: Array<{ month: number; fullName: string; year: number; label: string }> = []
    const seenMonthKeys = new Set<string>()

    for (const bStr of bulan) {
      const parsed = parseMonthStr(bStr, serverFallbackYear)
      if (!parsed || parsed.month < 1 || parsed.month > 12 || parsed.year < 2020) {
        throw new Error(`Format bulan pembayaran tidak valid: "${bStr}"`)
      }
      const key = `${parsed.month}-${parsed.year}`
      if (seenMonthKeys.has(key)) {
        throw new Error(`Terdapat duplikat bulan pembayaran dalam pengajuan (${INDO_MONTHS_LONG[parsed.month - 1]} ${parsed.year})`)
      }
      seenMonthKeys.add(key)
      const fullName = INDO_MONTHS_LONG[parsed.month - 1]
      normalizedMonths.push({
        month: parsed.month,
        fullName,
        year: parsed.year,
        label: `${fullName} ${parsed.year}`,
      })
    }

    if (normalizedMonths.length === 0) {
      throw new Error("Daftar bulan pembayaran SPP wajib dipilih")
    }

    const student = await prisma.siswa.findUnique({
      where: { nis }
    })

    if (!student) {
      throw new Error("Siswa tidak ditemukan")
    }
    if (student.status === "Keluar") {
      throw new Error("Siswa berstatus Keluar tidak dapat mengajukan pembayaran SPP")
    }

    const timestamp = Date.now().toString().slice(-6)
    const random = Math.floor(1000 + Math.random() * 9000)
    const trxId = `TRX-${timestamp}-${random}`

    const singleNominal = Math.round(numericTotal / normalizedMonths.length)
    const normalizedLabels = normalizedMonths.map((m) => m.label)

    const newPayment = await prisma.$transaction(async (tx) => {
      // Guard anti-duplikasi: pastikan bulan & tahun yang diajukan belum Lunas atau Menunggu Verifikasi
      const activeExisting = await tx.pembayaran.findMany({
        where: {
          nis,
          status: { in: ["Menunggu", "Tervalidasi"] },
        },
        include: {
          detailPembayaran: true,
        },
      })

      const occupiedStatusMap = new Map<string, string>()
      for (const existingPay of activeExisting) {
        for (const d of existingPay.detailPembayaran) {
          const parsedExisting = parseMonthStr(`${d.bulan} ${d.tahun}`, serverFallbackYear)
          if (!parsedExisting) continue
          const mKey = `${parsedExisting.month}-${parsedExisting.year}`
          if (existingPay.status === "Tervalidasi" || !occupiedStatusMap.has(mKey)) {
            occupiedStatusMap.set(mKey, existingPay.status)
          }
        }
      }

      for (const reqMonth of normalizedMonths) {
        const mKey = `${reqMonth.month}-${reqMonth.year}`
        const existingStatus = occupiedStatusMap.get(mKey)
        if (existingStatus === "Tervalidasi") {
          throw new Error(`Tagihan bulan ${reqMonth.label} sudah berstatus Lunas.`)
        }
        if (existingStatus === "Menunggu") {
          throw new Error(`Tagihan bulan ${reqMonth.label} sudah diajukan dan sedang menunggu verifikasi.`)
        }
      }

      const payment = await tx.pembayaran.create({
        data: {
          id: trxId,
          nis,
          total: numericTotal,
          keterangan: `Pembayaran SPP ${normalizedLabels.join(", ")}`,
          tanggal: new Date(),
          buktiPath,
          pengirim: pengirim.trim(),
          catatan: catatan?.trim() || undefined,
          status: "Menunggu"
        }
      })

      for (const reqMonth of normalizedMonths) {
        await tx.detailPembayaran.create({
          data: {
            pembayaranId: payment.id,
            item: `SPP ${reqMonth.label}`,
            bulan: reqMonth.fullName,
            tahun: reqMonth.year,
            nominal: singleNominal
          }
        })
      }

      await tx.auditLog.create({
        data: {
          action: "PORTAL_PAYMENT_SUBMITTED",
          pembayaranId: payment.id,
          nis,
          performedByName: pengirim.trim() || student.nama,
          performedByEmail: "portal_public@rumahtahsin.id",
          catatan: `Mengirim pembayaran SPP sebesar Rp ${numericTotal.toLocaleString("id-ID")} untuk ${normalizedLabels.join(", ")}`
        }
      })

      return payment
    })

    // Trigger Web Push Notification ke Admin & Bendahara (Non-blocking async)
    NotificationService.notifyPaymentReceived({
      siswaNama: student.nama,
      total: newPayment.total,
      pembayaranId: newPayment.id,
    }).catch((err) => console.error("[SppService] Push notification trigger error:", err))

    return {
      id: newPayment.id,
      nis: newPayment.nis,
      total: newPayment.total,
      status: newPayment.status,
      bulan: normalizedLabels
    }
  }
}
