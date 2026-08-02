import { prisma } from "@/lib/prisma"

export interface PeriodeInput {
  nama: string
  tanggalMulai?: string | Date | null
  tanggalSelesai?: string | Date | null
  tanggalTemuPerdana?: string | Date | null
  tanggalKelasPerdana?: string | Date | null
  bulanMulaiSpp?: string | Date | null
  aktif?: boolean
}

export class PeriodeSettingsService {
  static async listPeriode() {
    return prisma.periodePendaftaran.findMany({
      orderBy: { createdAt: "desc" },
    })
  }

  static async createPeriode(data: PeriodeInput) {
    if (!data.nama?.trim()) throw new Error("Nama periode tidak boleh kosong")

    // If new periode set as active, deactivate the rest first
    if (data.aktif) {
      await prisma.periodePendaftaran.updateMany({ data: { aktif: false } })
    }

    const tMulai = data.tanggalMulai ? new Date(data.tanggalMulai) : null
    const tSelesai = data.tanggalSelesai ? new Date(data.tanggalSelesai) : null
    const tTemu = data.tanggalTemuPerdana ? new Date(data.tanggalTemuPerdana) : null
    const tKelas = data.tanggalKelasPerdana ? new Date(data.tanggalKelasPerdana) : null
    const bSpp = data.bulanMulaiSpp ? new Date(data.bulanMulaiSpp) : null

    return prisma.periodePendaftaran.create({
      data: {
        nama: data.nama.trim(),
        tanggalMulai: tMulai,
        tanggalSelesai: tSelesai,
        tanggalTemuPerdana: tTemu,
        tanggalKelasPerdana: tKelas,
        bulanMulaiSpp: bSpp,
        aktif: data.aktif ?? false,
      },
    })
  }

  static async updatePeriode(id: string, data: Partial<PeriodeInput>) {
    // If activating this periode, deactivate all others first
    if (data.aktif === true) {
      await prisma.periodePendaftaran.updateMany({ data: { aktif: false } })
    }

    const tMulai = data.tanggalMulai !== undefined ? (data.tanggalMulai ? new Date(data.tanggalMulai) : null) : undefined
    const tSelesai = data.tanggalSelesai !== undefined ? (data.tanggalSelesai ? new Date(data.tanggalSelesai) : null) : undefined
    const tTemu = data.tanggalTemuPerdana !== undefined ? (data.tanggalTemuPerdana ? new Date(data.tanggalTemuPerdana) : null) : undefined
    const tKelas = data.tanggalKelasPerdana !== undefined ? (data.tanggalKelasPerdana ? new Date(data.tanggalKelasPerdana) : null) : undefined
    const bSpp = data.bulanMulaiSpp !== undefined ? (data.bulanMulaiSpp ? new Date(data.bulanMulaiSpp) : null) : undefined

    return prisma.periodePendaftaran.update({
      where: { id },
      data: {
        ...(data.nama !== undefined && { nama: data.nama.trim() }),
        ...(tMulai !== undefined && { tanggalMulai: tMulai }),
        ...(tSelesai !== undefined && { tanggalSelesai: tSelesai }),
        ...(tTemu !== undefined && { tanggalTemuPerdana: tTemu }),
        ...(tKelas !== undefined && { tanggalKelasPerdana: tKelas }),
        ...(bSpp !== undefined && { bulanMulaiSpp: bSpp }),
        ...(data.aktif !== undefined && { aktif: data.aktif }),
      },
    })
  }

  static async deletePeriode(id: string) {
    // Check if any siswa or kelas is linked to this periode
    const [siswaCount, kelasCount] = await Promise.all([
      prisma.siswa.count({ where: { periodeId: id } }),
      prisma.kelas.count({ where: { periodeId: id } }),
    ])

    if (siswaCount > 0 || kelasCount > 0) {
      throw new Error(
        `Periode tidak dapat dihapus karena masih terhubung dengan ${siswaCount} siswa dan ${kelasCount} kelas`
      )
    }

    return prisma.periodePendaftaran.delete({ where: { id } })
  }
}
