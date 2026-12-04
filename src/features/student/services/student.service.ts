import { prisma } from "@/lib/prisma"
import { StatusSiswa, Gender, Role } from "@prisma/client"
import bcrypt from "bcryptjs"
import { getMonthIndex, formatDateIndo } from "@/utils/date-utils"
import { StudentStatusService } from "./student-status.service"

export class StudentService {
  private static parseTanggalDaftar(dateStr: string | null | undefined): Date {
    if (!dateStr) return new Date()
    const parts = dateStr.trim().split(/\s+/)
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10)
      const monthStr = parts[1].substring(0, 3)
      const year = parseInt(parts[2], 10)
      const month = getMonthIndex(monthStr) - 1
      return new Date(year, month, day)
    }
    const d = new Date(dateStr)
    return isNaN(d.getTime()) ? new Date() : d
  }

  private static formatTanggalDaftar(date: Date): string {
    return formatDateIndo(date, "short")
  }

  static async listSiswa(filters: {
    page?: number
    limit?: number
    q?: string
    kelasId?: string
    kelas?: string
    kelompokId?: string
    status?: string
    periode?: string
    sortBy?: string
  }) {
    const page = Math.max(1, filters.page || 1)
    const limit = Math.max(1, filters.limit || 30)
    const skip = (page - 1) * limit

    const whereClause: any = {}

    // Status filter (validasi terhadap enum StatusSiswa agar tidak melempar Prisma error 500)
    if (filters.status && filters.status !== "all" && filters.status !== "semua") {
      const validStatuses = Object.values(StatusSiswa) as string[]
      if (validStatuses.includes(filters.status)) {
        whereClause.status = filters.status as StatusSiswa
      } else {
        whereClause.nis = "__invalid_status__"
      }
    }

    // Kelas filter (supports kelasId or legacy kelas name)
    const activeKelasFilter = filters.kelasId || filters.kelas
    if (activeKelasFilter && activeKelasFilter !== "all" && activeKelasFilter !== "semua") {
      whereClause.siswaKelas = {
        some: {
          OR: [
            { kelasId: activeKelasFilter },
            { kelas: { nama: { contains: activeKelasFilter, mode: "insensitive" } } }
          ]
        }
      }
    }

    // Kelompok filter
    if (filters.kelompokId && filters.kelompokId !== "all" && filters.kelompokId !== "semua") {
      whereClause.siswaKelompok = {
        some: { kelompokId: filters.kelompokId }
      }
    }

    // Periode filter (supports periodeId or periode_nama)
    if (filters.periode && filters.periode !== "all" && filters.periode !== "semua") {
      whereClause.periode = {
        OR: [
          { id: filters.periode },
          { nama: { contains: filters.periode, mode: "insensitive" } }
        ]
      }
    }

    // Search query filter
    if (filters.q && filters.q.trim()) {
      const qStr = filters.q.trim()
      whereClause.AND = whereClause.AND || []
      whereClause.AND.push({
        OR: [
          { nama: { contains: qStr, mode: "insensitive" } },
          { nis: { contains: qStr, mode: "insensitive" } }
        ]
      })
    }

    // Sorting logic
    let orderByClause: any = { createdAt: "desc" }
    switch (filters.sortBy) {
      case "oldest":
        orderByClause = { createdAt: "asc" }
        break
      case "name-asc":
        orderByClause = { nama: "asc" }
        break
      case "name-desc":
        orderByClause = { nama: "desc" }
        break
      case "newest":
      default:
        orderByClause = { createdAt: "desc" }
        break
    }

    // Execute database queries in parallel for maximum performance
    const [siswaList, totalCount, periods] = await Promise.all([
      prisma.siswa.findMany({
        where: whereClause,
        skip,
        take: limit,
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
        },
        orderBy: orderByClause
      }),
      prisma.siswa.count({ where: whereClause }),
      prisma.periodePendaftaran.findMany({
        select: { id: true, nama: true, aktif: true }
      })
    ])

    const periodMap = new Map(periods.map((p) => [p.id, p]))
    const uniquePeriods = Array.from(new Set(periods.map((p) => p.nama).filter(Boolean)))

    const formattedData = siswaList.map((s) => {
      const formattedDate = s.tanggalDaftar ? this.formatTanggalDaftar(s.tanggalDaftar) : ""
      const period = s.periodeId ? periodMap.get(s.periodeId) : null
      const firstKelas = s.siswaKelas[0]?.kelas.nama || ""
      const firstKelompok = s.siswaKelompok[0]?.kelompok.nama || ""

      return {
        ...s,
        kelas: firstKelas,
        tanggalDaftar: formattedDate,
        jenisKelamin: (s.jenisKelamin === "Laki_laki" ? "Laki-laki" : "Perempuan") as "Laki-laki" | "Perempuan",
        periode: period ? { id: period.id, nama: period.nama, aktif: period.aktif } : null,
        periode_nama: period?.nama || null,
        kelas_ids: s.siswaKelas.map((cj) => cj.kelasId),
        kelompok_ids: s.siswaKelompok.map((gj) => gj.kelompokId),
        kelompok_nama: firstKelompok
      }
    })

    return {
      data: formattedData,
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1,
      uniquePeriods
    }
  }

  static async getSiswaByNis(nis: string) {
    const s = await prisma.siswa.findUnique({
      where: { nis },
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
        riwayatStudi: {
          orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
        }
      }
    })
    if (!s) return null

    const formattedDate = s.tanggalDaftar ? this.formatTanggalDaftar(s.tanggalDaftar) : ""

    const period = s.periodeId
      ? await prisma.periodePendaftaran.findUnique({ where: { id: s.periodeId } })
      : null

    const firstKelas = s.siswaKelas[0]?.kelas.nama || ""

    return {
      ...s,
      kelas: firstKelas,
      tanggalDaftar: formattedDate,
      jenisKelamin: s.jenisKelamin === "Laki_laki" ? "Laki-laki" : "Perempuan",
      periode: period ? { id: period.id, nama: period.nama, aktif: period.aktif } : null,
      periode_nama: period?.nama || null,
      kelas_ids: s.siswaKelas.map((cj: { kelasId: string }) => cj.kelasId),
      kelompok_ids: s.siswaKelompok.map((gj: { kelompokId: string }) => gj.kelompokId)
    }
  }

  static async createSiswa(data: {
    nis?: string
    nama: string
    kelas?: string
    status?: string
    tanggalDaftar?: string
    whatsapp: string
    jenisKelamin: string
    ttl: string
    alamat: string
    namaAyah: string
    hpAyah: string
    namaIbu: string
    hpIbu: string
    formData?: any
    kelas_ids?: string[]
    kelompok_ids?: string[]
    periode_id?: string
  }) {
    const nis = data.nis || `RT-2024-${Math.floor(1000 + Math.random() * 9000)}`
    const parsedDate = this.parseTanggalDaftar(data.tanggalDaftar)
    const genderVal = data.jenisKelamin === "Laki-laki" ? Gender.Laki_laki : Gender.Perempuan
    const statusVal = (data.status as StatusSiswa) || StatusSiswa.Aktif

    const created = await prisma.siswa.create({
      data: {
        nis,
        nama: data.nama,
        status: statusVal,
        tanggalDaftar: parsedDate,
        whatsapp: data.whatsapp,
        jenisKelamin: genderVal,
        ttl: data.ttl,
        alamat: data.alamat,
        namaAyah: data.namaAyah,
        hpAyah: data.hpAyah,
        namaIbu: data.namaIbu,
        hpIbu: data.hpIbu,
        formData: data.formData ?? {},
        periodeId: data.periode_id || null
      }
    })

    let classIdsToInsert = data.kelas_ids || []
    if (classIdsToInsert.length === 0 && data.kelas) {
      const matchedKelas = await prisma.kelas.findFirst({
        where: {
          OR: [
            { nama: data.kelas },
            { id: data.kelas }
          ]
        }
      })
      if (matchedKelas) {
        classIdsToInsert = [matchedKelas.id]
      }
    }

    if (classIdsToInsert.length > 0) {
      await prisma.siswaKelas.createMany({
        data: classIdsToInsert.map((id) => ({
          siswaNis: nis,
          kelasId: id
        }))
      })
    }

    if (data.kelompok_ids && data.kelompok_ids.length > 0) {
      await prisma.siswaKelompok.createMany({
        data: data.kelompok_ids.map((id) => ({
          siswaNis: nis,
          kelompokId: id
        }))
      })
    }

    return created
  }

  static async updateSiswa(nis: string, data: {
    nis?: string
    newNis?: string
    nama?: string
    kelas?: string
    status?: string
    tanggalDaftar?: string
    whatsapp?: string
    jenisKelamin?: string
    ttl?: string
    alamat?: string
    namaAyah?: string
    hpAyah?: string
    namaIbu?: string
    hpIbu?: string
    formData?: any
    kelas_ids?: string[]
    kelompok_ids?: string[]
    periode_id?: string
  }) {
    const existing = await prisma.siswa.findUnique({
      where: { nis }
    })
    if (!existing) {
      throw new Error("Siswa tidak ditemukan")
    }

    let targetNis = nis
    const requestedNewNis = data.newNis || data.nis

    if (requestedNewNis && requestedNewNis.trim() !== nis) {
      const cleanNewNis = requestedNewNis.trim()

      if (!/^[A-Za-z0-9\-_]+$/.test(cleanNewNis)) {
        throw new Error("Format NIS hanya boleh memuat huruf, angka, tanda hubung (-), dan underscore (_).")
      }

      const nisConflict = await prisma.siswa.findUnique({
        where: { nis: cleanNewNis }
      })
      if (nisConflict) {
        throw new Error(`NIS '${cleanNewNis}' sudah digunakan oleh santri lain (${nisConflict.nama}).`)
      }

      targetNis = cleanNewNis
    }

    const updateData: any = {}
    if (targetNis !== nis) updateData.nis = targetNis
    if (data.nama !== undefined) updateData.nama = data.nama
    if (data.status !== undefined) updateData.status = data.status as StatusSiswa
    if (data.tanggalDaftar !== undefined) updateData.tanggalDaftar = this.parseTanggalDaftar(data.tanggalDaftar)
    if (data.whatsapp !== undefined) updateData.whatsapp = data.whatsapp || ""
    if (data.jenisKelamin !== undefined) updateData.jenisKelamin = data.jenisKelamin === "Laki-laki" ? Gender.Laki_laki : Gender.Perempuan
    if (data.ttl !== undefined) updateData.ttl = data.ttl || ""
    if (data.alamat !== undefined) updateData.alamat = data.alamat || ""
    if (data.namaAyah !== undefined) updateData.namaAyah = data.namaAyah || null
    if (data.hpAyah !== undefined) updateData.hpAyah = data.hpAyah || null
    if (data.namaIbu !== undefined) updateData.namaIbu = data.namaIbu || null
    if (data.hpIbu !== undefined) updateData.hpIbu = data.hpIbu || null
    if (data.formData !== undefined) updateData.formData = data.formData
    if (data.periode_id !== undefined) updateData.periodeId = data.periode_id || null

    return await prisma.$transaction(async (tx) => {
      const updated = await tx.siswa.update({
        where: { nis },
        data: updateData
      })

      let classIdsToUpdate = data.kelas_ids
      if (classIdsToUpdate === undefined && data.kelas !== undefined) {
        const matchedKelas = await tx.kelas.findFirst({
          where: {
            OR: [
              { nama: data.kelas },
              { id: data.kelas }
            ]
          }
        })
        if (matchedKelas) {
          classIdsToUpdate = [matchedKelas.id]
        }
      }

      if (classIdsToUpdate !== undefined) {
        await tx.siswaKelas.deleteMany({ where: { siswaNis: targetNis } })
        if (classIdsToUpdate.length > 0) {
          await tx.siswaKelas.createMany({
            data: classIdsToUpdate.map((id) => ({
              siswaNis: targetNis,
              kelasId: id
            }))
          })
        }
      }

      if (data.kelompok_ids !== undefined) {
        await tx.siswaKelompok.deleteMany({ where: { siswaNis: targetNis } })
        if (data.kelompok_ids.length > 0) {
          await tx.siswaKelompok.createMany({
            data: data.kelompok_ids.map((id) => ({
              siswaNis: targetNis,
              kelompokId: id
            }))
          })
        }
      }

      if (targetNis !== nis) {
        await tx.auditLog.create({
          data: {
            action: "UPDATE_NIS",
            nis: targetNis,
            performedByName: "Administrator",
            performedByEmail: "admin@tahsin.com",
            catatan: `Mengubah NIS santri (${existing.nama}) dari '${nis}' menjadi '${targetNis}'`
          }
        })
      }

      return updated
    })
  }

  static async deleteSiswa(nis: string) {
    return prisma.siswa.delete({
      where: { nis }
    })
  }

  static async transferKelas(nis: string, data: {
    kelas_ids: string[]
    kelompok_id?: string | null
  }) {
    const student = await prisma.siswa.findUnique({
      where: { nis }
    })
    if (!student) {
      throw new Error("Siswa tidak ditemukan")
    }

    await prisma.$transaction([
      prisma.siswaKelas.deleteMany({ where: { siswaNis: nis } }),
      ...(data.kelas_ids.length > 0
        ? [
          prisma.siswaKelas.createMany({
            data: data.kelas_ids.map((id) => ({
              siswaNis: nis,
              kelasId: id
            }))
          })
        ]
        : []),
      prisma.siswaKelompok.deleteMany({ where: { siswaNis: nis } }),
      ...(data.kelompok_id
        ? [
          prisma.siswaKelompok.create({
            data: {
              siswaNis: nis,
              kelompokId: data.kelompok_id
            }
          })
        ]
        : [])
    ])

    return { ok: true }
  }

  static async updateSiswaStatus(nis: string, status: string) {
    const student = await prisma.siswa.findUnique({
      where: { nis }
    })
    if (!student) {
      throw new Error("Siswa tidak ditemukan")
    }

    const validStatuses = [StatusSiswa.Aktif, StatusSiswa.Cuti, StatusSiswa.Keluar, StatusSiswa.Lulus]
    if (!validStatuses.includes(status as StatusSiswa)) {
      throw new Error("Status tidak valid")
    }

    if (student.status !== status) {
      await StudentStatusService.createStatusTransition({
        siswaNis: nis,
        status: status as StatusSiswa,
        tanggalMulai: new Date(),
        alasan: "Pembaruan status santri",
        approvedBy: "Admin Sistem"
      })
    }

    return { ok: true }
  }

  static async prosesKenaikanKelas(data: {
    siswaNis: string
    targetKelasId: string
    targetKelompokId?: string | null
    tanggalMulai: string | Date
    catatan?: string
  }) {
    const student = await prisma.siswa.findUnique({
      where: { nis: data.siswaNis },
      include: {
        siswaKelas: true,
        siswaKelompok: true,
        riwayatKelas: {
          orderBy: { tanggalMulai: "desc" }
        }
      }
    })
    if (!student) throw new Error("Siswa tidak ditemukan")

    const startDate = typeof data.tanggalMulai === "string"
      ? new Date(data.tanggalMulai)
      : data.tanggalMulai

    if (isNaN(startDate.getTime())) {
      throw new Error("Tanggal mulai tidak valid")
    }

    const currentKelasId = student.siswaKelas[0]?.kelasId
    const currentKelompokId = student.siswaKelompok[0]?.kelompokId

    return await prisma.$transaction(async (tx) => {
      // 1. Close current active riwayat (if any)
      const activeRiwayat = student.riwayatKelas.find((r) => !r.tanggalSelesai)
      if (activeRiwayat) {
        await tx.riwayatSiswaKelas.update({
          where: { id: activeRiwayat.id },
          data: {
            tanggalSelesai: startDate,
            statusLulus: true
          }
        })
      } else if (currentKelasId) {
        // If legacy student without riwayat, record the past class history
        await tx.riwayatSiswaKelas.create({
          data: {
            siswaNis: data.siswaNis,
            kelasId: currentKelasId,
            kelompokId: currentKelompokId,
            tanggalMulai: student.tanggalDaftar || startDate,
            tanggalSelesai: startDate,
            statusLulus: true,
            catatan: "Selesai/Lulus dari kelas sebelumnya"
          }
        })
      }

      // 2. Create new active riwayat for target class
      const newRiwayat = await tx.riwayatSiswaKelas.create({
        data: {
          siswaNis: data.siswaNis,
          kelasId: data.targetKelasId,
          kelompokId: data.targetKelompokId || null,
          tanggalMulai: startDate,
          tanggalSelesai: null,
          statusLulus: false,
          catatan: data.catatan || "Kenaikan / Perpindahan Kelas"
        }
      })

      // 3. Update active SiswaKelas relation
      await tx.siswaKelas.deleteMany({ where: { siswaNis: data.siswaNis } })
      await tx.siswaKelas.create({
        data: {
          siswaNis: data.siswaNis,
          kelasId: data.targetKelasId
        }
      })

      // 4. Update active SiswaKelompok relation
      await tx.siswaKelompok.deleteMany({ where: { siswaNis: data.siswaNis } })
      if (data.targetKelompokId) {
        await tx.siswaKelompok.create({
          data: {
            siswaNis: data.siswaNis,
            kelompokId: data.targetKelompokId
          }
        })
      }

      return newRiwayat
    })
  }

  static async getRiwayatKelasSiswa(siswaNis: string) {
    return prisma.riwayatSiswaKelas.findMany({
      where: { siswaNis },
      include: {
        kelas: true,
        kelompok: true
      },
      orderBy: { tanggalMulai: "asc" }
    })
  }
}
