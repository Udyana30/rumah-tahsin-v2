import { prisma } from "@/lib/prisma"
import { ESSENTIAL_STARTER_SCHEMA } from "../class.constants"
import { sanitizeOptionalWhatsAppPhone } from "@/utils/whatsapp-utils"

export class ClassService {
  static async listKelas() {
    const classes = await prisma.kelas.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        parentPrerequisites: {
          include: {
            parentKelas: {
              select: { id: true, nama: true, slug: true }
            }
          }
        }
      }
    })

    return Promise.all(
      classes.map(async (k) => {
        const kelompokList = await prisma.kelompok.findMany({
          where: { kelasId: k.id },
          select: { kapasitas: true }
        })
        const kelompokCount = kelompokList.length
        const totalKelompokKapasitas = kelompokList.reduce((sum, g) => sum + (g.kapasitas || 0), 0)

        const pendaftarCount = await prisma.pendaftarDinamis.count({
          where: {
            kelasId: k.id,
            status: { not: "Siswa_Aktif" }
          }
        })

        const siswaCount = await prisma.siswaKelas.count({
          where: {
            kelasId: k.id,
            siswa: { status: "Aktif" }
          }
        })

        const prerequisiteClasses = k.parentPrerequisites.map((p) => p.parentKelas)
        const prerequisiteIds = prerequisiteClasses.map((p) => p.id)

        return {
          ...k,
          kelompok_count: kelompokCount,
          total_kelompok_kapasitas: totalKelompokKapasitas,
          pendaftar_count: pendaftarCount,
          siswa_count: siswaCount,
          prerequisiteClasses,
          prerequisiteIds,
          isTingkatLanjut: prerequisiteIds.length > 0
        }
      })
    )
  }

  static async getKelasById(id: string) {
    const kelas = await prisma.kelas.findUnique({
      where: { id },
      include: {
        parentPrerequisites: {
          include: {
            parentKelas: {
              select: { id: true, nama: true, slug: true }
            }
          }
        }
      }
    })

    if (!kelas) return null

    const kelompok = await prisma.kelompok.findMany({
      where: { kelasId: id }
    })

    const prerequisiteClasses = kelas.parentPrerequisites.map((p) => p.parentKelas)
    const prerequisiteIds = prerequisiteClasses.map((p) => p.id)

    return {
      ...kelas,
      kelompok,
      prerequisiteClasses,
      prerequisiteIds,
      isTingkatLanjut: prerequisiteIds.length > 0
    }
  }

  static async getKelasBySlug(slug: string) {
    const kelas = await prisma.kelas.findUnique({
      where: { slug },
      include: {
        parentPrerequisites: {
          include: {
            parentKelas: {
              select: { id: true, nama: true, slug: true }
            }
          }
        }
      }
    })

    if (!kelas) return null

    const prerequisiteClasses = kelas.parentPrerequisites.map((p) => p.parentKelas)
    const prerequisiteIds = prerequisiteClasses.map((p) => p.id)

    return {
      ...kelas,
      prerequisiteClasses,
      prerequisiteIds,
      isTingkatLanjut: prerequisiteIds.length > 0
    }
  }

  static async createKelas(data: {
    nama: string
    slug: string
    deskripsi?: string
    biaya: number
    biayaBerlakuMulai?: Date | string | null
    kapasitas: number
    jadwal: any
    bannerUrl?: string
    instruksi?: string
    rekeningInfo?: string
    nomorAdmin?: string | null
    nomor_admin?: string | null
    formSchema: any
    gambarUrls?: any
    aktif?: boolean
    periodeId?: string
    prerequisiteIds?: string[]
  }) {
    const existing = await prisma.kelas.findUnique({
      where: { slug: data.slug }
    })
    if (existing) {
      throw new Error("Slug kelas sudah dipakai")
    }

    const hasPrerequisites = Boolean(data.prerequisiteIds && data.prerequisiteIds.length > 0)
    // Rule: Pada kelas tingkat lanjut form pendaftaran otomatis diset ke nonaktif (aktif = false)
    const isAktif = hasPrerequisites ? false : (data.aktif ?? true)

    let berlakuDate: Date | null = null
    if (data.biayaBerlakuMulai) {
      if (data.biayaBerlakuMulai instanceof Date) {
        berlakuDate = data.biayaBerlakuMulai
      } else if (typeof data.biayaBerlakuMulai === "string") {
        const parts = data.biayaBerlakuMulai.split("-")
        if (parts.length === 3) {
          berlakuDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10))
        } else {
          const parsed = new Date(data.biayaBerlakuMulai)
          if (!isNaN(parsed.getTime())) berlakuDate = parsed
        }
      }
    }

    const cleanNomorAdmin = sanitizeOptionalWhatsAppPhone(
      data.nomorAdmin !== undefined ? data.nomorAdmin : data.nomor_admin
    )

    return prisma.kelas.create({
      data: {
        nama: data.nama,
        slug: data.slug,
        deskripsi: data.deskripsi || "",
        biaya: data.biaya ?? 150000,
        biayaBerlakuMulai: berlakuDate,
        kapasitas: data.kapasitas ?? 30,
        jadwal: data.jadwal ?? [],
        bannerUrl: data.bannerUrl || null,
        instruksi: data.instruksi || null,
        rekeningInfo: data.rekeningInfo || null,
        nomorAdmin: cleanNomorAdmin,
        formSchema: data.formSchema !== undefined ? data.formSchema : ESSENTIAL_STARTER_SCHEMA,
        gambarUrls: data.gambarUrls ?? [],
        aktif: isAktif,
        periodeId: data.periodeId || null,
        parentPrerequisites: hasPrerequisites
          ? {
              create: data.prerequisiteIds!.map((parentId) => ({
                parentKelasId: parentId
              }))
            }
          : undefined
      },
      include: {
        parentPrerequisites: {
          include: {
            parentKelas: {
              select: { id: true, nama: true, slug: true }
            }
          }
        }
      }
    })
  }

  static async updateKelas(
    id: string,
    data: Partial<{
      nama: string
      slug: string
      deskripsi?: string
      biaya: number
      biayaBerlakuMulai?: Date | string | null
      kapasitas: number
      jadwal: any
      bannerUrl?: string
      instruksi?: string
      rekeningInfo?: string
      nomorAdmin?: string | null
      nomor_admin?: string | null
      formSchema: any
      gambarUrls: any
      aktif?: boolean
      periodeId?: string
      prerequisiteIds?: string[]
    }>
  ) {
    const oldKelas = await prisma.kelas.findUnique({
      where: { id },
      include: { parentPrerequisites: true }
    })
    if (!oldKelas) {
      throw new Error("Kelas tidak ditemukan")
    }

    let nextPrerequisites = oldKelas.parentPrerequisites.map((p) => p.parentKelasId)
    if (data.prerequisiteIds !== undefined) {
      nextPrerequisites = data.prerequisiteIds
    }

    const hasPrerequisites = nextPrerequisites.length > 0

    let berlakuDate: Date | null = oldKelas.biayaBerlakuMulai
    if (data.biayaBerlakuMulai !== undefined) {
      if (!data.biayaBerlakuMulai) {
        berlakuDate = null
      } else if (data.biayaBerlakuMulai instanceof Date) {
        berlakuDate = data.biayaBerlakuMulai
      } else if (typeof data.biayaBerlakuMulai === "string") {
        const parts = data.biayaBerlakuMulai.split("-")
        if (parts.length === 3) {
          berlakuDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10))
        } else {
          const parsed = new Date(data.biayaBerlakuMulai)
          if (!isNaN(parsed.getTime())) berlakuDate = parsed
        }
      }
    }

    const rawFormSchema = data.formSchema !== undefined ? data.formSchema : oldKelas.formSchema
    const normalizedFormSchema = Array.isArray(rawFormSchema)
      ? rawFormSchema.map((item: any) => ({
          ...item,
          type: item.type === "select" ? "dropdown" : item.type,
        }))
      : []

    const hasIncomingNomorAdmin =
      data.nomorAdmin !== undefined || data.nomor_admin !== undefined
    const resolvedNomorAdmin = hasIncomingNomorAdmin
      ? sanitizeOptionalWhatsAppPhone(
          data.nomorAdmin !== undefined ? data.nomorAdmin : data.nomor_admin
        )
      : oldKelas.nomorAdmin

    // Merge incoming data
    const merged = {
      nama: data.nama !== undefined ? data.nama : oldKelas.nama,
      slug: data.slug !== undefined ? data.slug : oldKelas.slug,
      deskripsi: data.deskripsi !== undefined ? data.deskripsi : oldKelas.deskripsi,
      biaya: data.biaya !== undefined ? data.biaya : oldKelas.biaya,
      biayaBerlakuMulai: berlakuDate,
      kapasitas: data.kapasitas !== undefined ? data.kapasitas : oldKelas.kapasitas,
      jadwal: data.jadwal !== undefined ? data.jadwal : oldKelas.jadwal,
      bannerUrl: data.bannerUrl !== undefined ? data.bannerUrl : oldKelas.bannerUrl,
      instruksi: data.instruksi !== undefined ? data.instruksi : oldKelas.instruksi,
      rekeningInfo: data.rekeningInfo !== undefined ? data.rekeningInfo : oldKelas.rekeningInfo,
      nomorAdmin: resolvedNomorAdmin,
      formSchema: normalizedFormSchema,
      gambarUrls: data.gambarUrls !== undefined ? data.gambarUrls : oldKelas.gambarUrls,
      // If hasPrerequisites is true, form pendaftaran is auto disabled (aktif = false)
      aktif: hasPrerequisites ? false : (data.aktif !== undefined ? data.aktif : oldKelas.aktif),
      periodeId: data.periodeId !== undefined ? data.periodeId : oldKelas.periodeId,
    }

    if (merged.slug) {
      const existing = await prisma.kelas.findUnique({
        where: { slug: merged.slug }
      })
      if (existing && existing.id !== id) {
        throw new Error("Slug kelas sudah dipakai")
      }
    }

    // Use transaction if prerequisiteIds are updated
    if (data.prerequisiteIds !== undefined) {
      await prisma.kelasPrerequisite.deleteMany({
        where: { childKelasId: id }
      })
      if (data.prerequisiteIds.length > 0) {
        await prisma.kelasPrerequisite.createMany({
          data: data.prerequisiteIds.map((parentId) => ({
            childKelasId: id,
            parentKelasId: parentId
          }))
        })
      }
    }

    const updated = await prisma.kelas.update({
      where: { id },
      data: {
        nama: merged.nama,
        slug: merged.slug,
        deskripsi: merged.deskripsi || "",
        biaya: merged.biaya ?? 150000,
        biayaBerlakuMulai: merged.biayaBerlakuMulai,
        kapasitas: merged.kapasitas ?? 30,
        jadwal: merged.jadwal ?? [],
        bannerUrl: merged.bannerUrl || null,
        instruksi: merged.instruksi || null,
        rekeningInfo: merged.rekeningInfo || null,
        nomorAdmin: merged.nomorAdmin ?? null,
        formSchema: merged.formSchema ?? [],
        gambarUrls: merged.gambarUrls ?? [],
        aktif: merged.aktif,
        periodeId: merged.periodeId || null
      },
      include: {
        parentPrerequisites: {
          include: {
            parentKelas: {
              select: { id: true, nama: true, slug: true }
            }
          }
        }
      }
    })

    return updated
  }

  static async deleteKelas(id: string) {
    const siswaCount = await prisma.siswaKelas.count({
      where: { kelasId: id }
    })

    if (siswaCount > 0) {
      throw new Error(`Tidak dapat menghapus: masih ada ${siswaCount} siswa di kelas ini`)
    }

    return prisma.kelas.delete({
      where: { id }
    })
  }
}
