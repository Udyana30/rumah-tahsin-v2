import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { RegistrationService } from "@/features/registration/services/registration.service"

export const dynamic = "force-dynamic"
export const revalidate = 0

// GET: Ambil detail kelas untuk formulir pendaftaran publik
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const kelas = await prisma.kelas.findFirst({
      where: { slug, aktif: true },
      include: {
        periode: {
          select: { nama: true }
        }
      }
    })

    if (!kelas) {
      return NextResponse.json(
        { detail: "Kelas tidak ditemukan atau tidak aktif" },
        { status: 404 }
      )
    }

    let periodeNama = kelas.periode?.nama || null
    if (!periodeNama) {
      const activePeriod = await prisma.periodePendaftaran.findFirst({
        where: { aktif: true }
      })
      if (activePeriod) {
        periodeNama = activePeriod.nama
      }
    }

    // Ambil rekening aktif
    const activeRekeningList = await prisma.settingsRekening.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" }
    })

    const rekeningList = activeRekeningList.length > 0
      ? activeRekeningList.map((r) => ({
          id: r.id,
          bank: r.bank,
          noRekening: r.noRekening,
          atasNama: r.atasNama,
          type: r.type,
          imageUrl: r.imageUrl,
          color: r.color,
        }))
      : [
          { id: "1", bank: "BSI", noRekening: "708820240001", atasNama: "Yayasan Al Fatih", type: "bank", color: "emerald" },
          { id: "2", bank: "Mandiri", noRekening: "1360030942806", atasNama: "Yayasan Al Fatih", type: "bank", color: "blue" }
        ]

    return NextResponse.json({
      id: kelas.id,
      nama: kelas.nama,
      slug: kelas.slug,
      deskripsi: kelas.deskripsi || "",
      biaya: kelas.biaya || 0,
      jadwal: kelas.jadwal || [],
      bannerUrl: kelas.bannerUrl || "",
      instruksi: kelas.instruksi || "",
      formSchema: kelas.formSchema || [],
      gambarUrls: kelas.gambarUrls || [],
      rekening: rekeningList,
      periode_nama: periodeNama,
    })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

// POST: Submit formulir pendaftaran baru
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const body = await req.json()
    const { searchParams } = new URL(req.url)
    const pendaftarId = searchParams.get("pendaftar_id") || body.id || body.pendaftarId || body.pendaftar_id || null
    const nomorPendaftaran = body.nomorPendaftaran || body.nomor_pendaftaran || null

    const result = await RegistrationService.createPendaftar(
      slug,
      body.formData,
      body.buktiPath || body.bukti_path || null,
      pendaftarId,
      nomorPendaftaran,
      body.utmParams
    )
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
