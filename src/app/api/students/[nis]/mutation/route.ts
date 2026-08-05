import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { StudentService } from "@/features/student/services/student.service"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { nis } = await params
    const body = await req.json()

    if (!body.targetKelasId || !body.tanggalMulai) {
      return NextResponse.json({ detail: "Kelas tujuan dan tanggal mulai wajib diisi" }, { status: 400 })
    }

    const result = await StudentService.prosesKenaikanKelas({
      siswaNis: nis,
      targetKelasId: body.targetKelasId,
      targetKelompokId: body.targetKelompokId,
      tanggalMulai: body.tanggalMulai,
      catatan: body.catatan
    })

    return NextResponse.json({ ok: true, data: result })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const { nis } = await params
    const riwayat = await StudentService.getRiwayatKelasSiswa(nis)

    return NextResponse.json({ ok: true, data: riwayat })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
