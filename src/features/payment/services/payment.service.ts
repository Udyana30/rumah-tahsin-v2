import { prisma } from "@/lib/prisma"
import { randomUUID } from "crypto"
import { parseMonthStr, getMonthIndex } from "@/utils/date-utils"
import { NotificationService } from "@/services/notification.service"

function isMonthValidForSiswa(monthStr: string, tanggalDaftar: Date | string): boolean {
  try {
    const target = parseMonthStr(monthStr)
    if (!target) return true

    const regDate = new Date(tanggalDaftar)
    if (isNaN(regDate.getTime())) return true

    const regYear = regDate.getFullYear()
    const regMonth = regDate.getMonth() + 1 // 1-indexed

    if (target.year < regYear) return false
    if (target.year === regYear && target.month <= regMonth) return false

    return true
  } catch {
    return true
  }
}

function checkConsecutivePayment(
  nis: string,
  monthsToPay: string[],
  tanggalDaftar: Date | string,
  existingPayments: any[]
): boolean {
  const parsedToPay = monthsToPay
    .map(parseMonthStr)
    .filter((p): p is { year: number; month: number } => p !== null)

  parsedToPay.sort((a, b) => a.year - b.year || a.month - b.month)
  if (parsedToPay.length === 0) return true

  const existingSet = new Set<string>()
  for (const pay of existingPayments) {
    if (pay.status === "Tervalidasi" || pay.status === "Menunggu") {
      for (const detail of pay.detailPembayaran || []) {
        const p = parseMonthStr(detail.bulan)
        if (p) {
          existingSet.add(`${p.year}-${p.month}`)
        }
      }
    }
  }

  const regDate = new Date(tanggalDaftar)
  if (isNaN(regDate.getTime())) return true

  const regYear = regDate.getFullYear()
  const regMonth = regDate.getMonth() + 1

  const maxToPay = parsedToPay[parsedToPay.length - 1]

  let currentYear = regYear
  let currentMonth = regMonth + 1
  if (currentMonth > 12) {
    currentYear += 1
    currentMonth = 1
  }

  while (currentYear < maxToPay.year || (currentYear === maxToPay.year && currentMonth <= maxToPay.month)) {
    const key = `${currentYear}-${currentMonth}`
    const isPaying = parsedToPay.some(p => p.year === currentYear && p.month === currentMonth)
    if (!existingSet.has(key) && !isPaying) {
      return false
    }

    currentMonth += 1
    if (currentMonth > 12) {
      currentYear += 1
      currentMonth = 1
    }
  }

  return true
}

function formatSppKeterangan(bulanList: string[]): string {
  if (!bulanList || bulanList.length === 0) {
    return "SPP"
  }
  if (bulanList.length === 1) {
    return `SPP ${bulanList[0]}`
  }
  if (bulanList.length === 2) {
    return `SPP ${bulanList[0]} dan ${bulanList[1]}`
  }
  return `SPP ${bulanList[0]} - ${bulanList[bulanList.length - 1]}`
}

export interface ListPaymentsOptions {
  page?: number
  limit?: number
  status?: string
  nis?: string
  q?: string
  kelasId?: string
  kelompokId?: string
  sortOrder?: "asc" | "desc"
}

export class PaymentService {
  static async listPayments(filters: ListPaymentsOptions = {}) {
    const page = Math.max(1, filters.page || 1)
    const limit = Math.max(1, Math.min(200, filters.limit || 30))
    const skip = (page - 1) * limit
    const sortOrder = filters.sortOrder === "asc" ? "asc" : "desc"

    const whereClause: any = { AND: [] }

    if (filters.status) {
      whereClause.AND.push({ status: filters.status as any })
    }

    if (filters.nis) {
      whereClause.AND.push({ nis: filters.nis })
    }

    if (filters.kelasId && filters.kelasId !== "all" && filters.kelasId !== "semua") {
      whereClause.AND.push({
        siswa: {
          siswaKelas: {
            some: { kelasId: filters.kelasId }
          }
        }
      })
    }

    if (filters.kelompokId && filters.kelompokId !== "all" && filters.kelompokId !== "semua") {
      whereClause.AND.push({
        siswa: {
          siswaKelompok: {
            some: { kelompokId: filters.kelompokId }
          }
        }
      })
    }

    if (filters.q && filters.q.trim()) {
      const q = filters.q.trim()
      whereClause.AND.push({
        OR: [
          { id: { contains: q, mode: "insensitive" } },
          { pengirim: { contains: q, mode: "insensitive" } },
          { nis: { contains: q, mode: "insensitive" } },
          { catatan: { contains: q, mode: "insensitive" } },
          { keterangan: { contains: q, mode: "insensitive" } },
          {
            siswa: {
              is: {
                OR: [
                  { nama: { contains: q, mode: "insensitive" } },
                  { nis: { contains: q, mode: "insensitive" } }
                ]
              }
            }
          }
        ]
      })
    }

    const finalWhere = whereClause.AND.length > 0 ? whereClause : {}

    const [total, payments] = await Promise.all([
      prisma.pembayaran.count({ where: finalWhere }),
      prisma.pembayaran.findMany({
        where: finalWhere,
        include: {
          detailPembayaran: true,
          siswa: {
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
              }
            }
          }
        },
        orderBy: {
          createdAt: sortOrder
        },
        skip,
        take: limit
      })
    ])

    return {
      payments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  }

  static async getPaymentDetail(id: string) {
    return prisma.pembayaran.findUnique({
      where: { id },
      include: {
        siswa: {
          include: {
            siswaKelas: true
          }
        },
        detailPembayaran: true
      }
    })
  }

  static async pembayaranPerKelas(kelas?: string, tahun?: number, kelompok?: string, periode?: string) {
    const targetTahun = tahun || new Date().getFullYear()

    // 1. Get student filter (Include all active and mutated lifecycle status)
    const siswaFilter: any = {}
    const andConditions: any[] = []

    if (kelas && kelas !== "semua") {
      const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(kelas)
      const kelasConditions: any[] = [{ slug: kelas }, { nama: kelas }]
      if (isUuid) {
        kelasConditions.push({ id: kelas })
      }

      const foundKelasList = await prisma.kelas.findMany({
        where: {
          OR: kelasConditions
        }
      })
      if (foundKelasList.length > 0) {
        const foundIds = foundKelasList.map((k) => k.id)
        andConditions.push({
          OR: [
            { siswaKelas: { some: { kelasId: { in: foundIds } } } },
            { riwayatKelas: { some: { kelasId: { in: foundIds } } } }
          ]
        })
      } else {
        return []
      }
    }

    if (kelompok && kelompok !== "semua") {
      const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(kelompok)
      const kelompokConditions: any[] = [{ nama: kelompok }]
      if (isUuid) {
        kelompokConditions.push({ id: kelompok })
      }

      const foundKelompokList = await prisma.kelompok.findMany({
        where: {
          OR: kelompokConditions
        }
      })
      if (foundKelompokList.length > 0) {
        const foundGroupIds = foundKelompokList.map((g) => g.id)
        andConditions.push({
          OR: [
            { siswaKelompok: { some: { kelompokId: { in: foundGroupIds } } } },
            { riwayatKelas: { some: { kelompokId: { in: foundGroupIds } } } }
          ]
        })
      } else {
        return []
      }
    }

    if (periode && periode !== "semua") {
      siswaFilter.periodeId = periode
    }

    if (andConditions.length > 0) {
      siswaFilter.AND = andConditions
    }

    // 2. Fetch all students matching filter
    const students = await prisma.siswa.findMany({
      where: siswaFilter,
      include: {
        siswaKelas: {
          include: { kelas: true }
        },
        siswaKelompok: {
          include: { kelompok: true }
        },
        riwayatKelas: {
          include: { kelas: true, kelompok: true },
          orderBy: { tanggalMulai: "asc" }
        },
        riwayatStudi: {
          orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
        }
      } as any,
      orderBy: { nama: "asc" }
    })

    // 3. Fetch all validated payments for target students across all years for multi-year arrear computation
    if (students.length === 0) {
      return []
    }

    const payments = await prisma.pembayaran.findMany({
      where: {
        status: "Tervalidasi",
        nis: { in: students.map((s) => s.nis) }
      },
      include: {
        detailPembayaran: true
      }
    })

    // Group payments by NIS for O(1) lookup
    const paymentsByNis = new Map<string, typeof payments>()
    for (const pay of payments) {
      if (!paymentsByNis.has(pay.nis)) {
        paymentsByNis.set(pay.nis, [])
      }
      paymentsByNis.get(pay.nis)!.push(pay)
    }

    const rows = []
    for (const student of (students as any[])) {
      const arr = Array(12).fill(0)
      const nominalArr = Array(12).fill(0)
      const studentKelasObj = student.siswaKelas?.[0]?.kelas
      const studentKelas = studentKelasObj?.nama || ""
      const kelasBiaya = studentKelasObj?.biaya ?? 150000

      const riwayatPembayaran: Array<{ bulan: string; tahun: number }> = []

      const studentPayments = paymentsByNis.get(student.nis) || []
      for (const pay of studentPayments) {
        for (const detail of pay.detailPembayaran) {
          riwayatPembayaran.push({ bulan: detail.bulan, tahun: detail.tahun })

          const p = parseMonthStr(detail.bulan, detail.tahun)
          if (p && p.year === targetTahun) {
            const idx = getMonthIndex(detail.bulan)
            if (idx >= 1 && idx <= 12) {
              arr[idx - 1] = 1
              nominalArr[idx - 1] = detail.nominal || kelasBiaya
            }
          }
        }
      }

      const studentKelompok = student.siswaKelompok?.[0]?.kelompok?.nama || ""

      rows.push({
        nis: student.nis,
        nama: student.nama,
        kelas: studentKelas,
        biaya: kelasBiaya,
        kelompok: studentKelompok,
        pembayaran: arr,
        nominalPembayaran: nominalArr,
        tanggalDaftar: student.tanggalDaftar,
        bulanMulaiSpp: student.bulanMulaiSpp,
        whatsapp: student.whatsapp,
        status: student.status,
        riwayatKelas: student.riwayatKelas || [],
        riwayatStudi: student.riwayatStudi || [],
        riwayatPembayaran
      })
    }

    return rows
  }

  static async validatePayment(id: string, action: { catatan?: string; performedByName: string; performedByEmail: string }) {
    const pay = await prisma.pembayaran.findUnique({
      where: { id }
    })

    if (!pay) {
      throw new Error("Pembayaran tidak ditemukan")
    }
    if (pay.status !== "Menunggu") {
      throw new Error("Pembayaran sudah diproses")
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.pembayaran.update({
        where: { id },
        data: {
          status: "Tervalidasi",
          validatedAt: new Date(),
          validatedBy: action.performedByName,
          catatan: action.catatan || null
        }
      })

      const existingAudit = await tx.auditLog.findFirst({
        where: { pembayaranId: id }
      })

      if (existingAudit) {
        await tx.auditLog.update({
          where: { id: existingAudit.id },
          data: {
            action: "validate_pembayaran",
            performedByName: action.performedByName,
            performedByEmail: action.performedByEmail,
            catatan: action.catatan || existingAudit.catatan,
            createdAt: new Date()
          }
        })
      } else {
        await tx.auditLog.create({
          data: {
            action: "validate_pembayaran",
            pembayaranId: id,
            nis: pay.nis,
            performedByName: action.performedByName,
            performedByEmail: action.performedByEmail,
            catatan: action.catatan || null
          }
        })
      }

      return updated
    })
  }

  static async rejectPayment(id: string, action: { catatan?: string; performedByName: string; performedByEmail: string }) {
    const pay = await prisma.pembayaran.findUnique({
      where: { id }
    })

    if (!pay) {
      throw new Error("Pembayaran tidak ditemukan")
    }
    if (pay.status !== "Menunggu") {
      throw new Error("Pembayaran sudah diproses")
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.pembayaran.update({
        where: { id },
        data: {
          status: "Ditolak",
          rejectedAt: new Date(),
          rejectedBy: action.performedByName,
          catatan: action.catatan || null
        }
      })

      const existingAudit = await tx.auditLog.findFirst({
        where: { pembayaranId: id }
      })

      if (existingAudit) {
        await tx.auditLog.update({
          where: { id: existingAudit.id },
          data: {
            action: "reject_pembayaran",
            performedByName: action.performedByName,
            performedByEmail: action.performedByEmail,
            catatan: action.catatan || existingAudit.catatan,
            createdAt: new Date()
          }
        })
      } else {
        await tx.auditLog.create({
          data: {
            action: "reject_pembayaran",
            pembayaranId: id,
            nis: pay.nis,
            performedByName: action.performedByName,
            performedByEmail: action.performedByEmail,
            catatan: action.catatan || null
          }
        })
      }

      return updated
    })
  }

  static async createPortalPayment(data: {
    nis: string
    bulan: string[]
    total: number
    buktiPath: string
    pengirim?: string
    catatan?: string
  }) {
    const student = await prisma.siswa.findUnique({
      where: { nis: data.nis },
      include: {
        siswaKelas: {
          include: { kelas: true }
        }
      }
    })

    if (!student) {
      throw new Error("NIS tidak terdaftar")
    }

    const tglDaftar = student.tanggalDaftar
    if (tglDaftar) {
      for (const b of data.bulan) {
        if (!isMonthValidForSiswa(b, tglDaftar)) {
          const dateStr = tglDaftar.toISOString().slice(0, 10)
          throw new Error(`Bulan ${b} tidak dapat dipilih karena sebelum tanggal mendaftar (${dateStr})`)
        }
      }
    }

    // Enforce consecutive payment sequence
    const existingPayments = await prisma.pembayaran.findMany({
      where: { nis: data.nis },
      include: { detailPembayaran: true }
    })

    if (!checkConsecutivePayment(data.nis, data.bulan, tglDaftar || "", existingPayments)) {
      throw new Error("Pembayaran harus dilakukan secara berurutan tanpa melompati bulan yang belum dibayar.")
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "")
    const randomDigits = Math.floor(1000 + Math.random() * 9000).toString()
    const txId = `TRX-${dateStr}-${randomDigits}`

    const monthsCount = Math.max(data.bulan.length, 1)
    const nominalPerMonth = Math.floor(data.total / monthsCount)
    const studentKelas = student.siswaKelas[0]?.kelas?.nama || ""

    const rincian = data.bulan.map((b) => {
      const parsed = parseMonthStr(b)
      return {
        item: `SPP ${b}`,
        bulan: b,
        tahun: parsed?.year || new Date().getFullYear(),
        nominal: nominalPerMonth
      }
    })

    const res = await prisma.$transaction(async (tx) => {
      const created = await tx.pembayaran.create({
        data: {
          id: txId,
          nis: data.nis,
          total: data.total,
          keterangan: formatSppKeterangan(data.bulan),
          tanggal: new Date(),
          buktiPath: data.buktiPath,
          pengirim: data.pengirim || student.namaAyah || student.nama,
          catatan: data.catatan || null,
          status: "Menunggu",
          detailPembayaran: {
            create: rincian.map((r) => ({
              item: r.item,
              bulan: r.bulan,
              tahun: r.tahun,
              nominal: r.nominal
            }))
          }
        }
      })

      return { ok: true, id: created.id }
    })

    // Trigger Notifikasi Web Push Asinkron (Non-blocking) ke Admin & Bendahara
    NotificationService.notifyPaymentReceived({
      siswaNama: student.nama,
      total: data.total,
      pembayaranId: res.id,
    }).catch((err) => console.error("[PaymentService] Push Notification trigger error:", err))

    return res
  }
}
