import { NextRequest, NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const { nis } = await params
    if (!nis) {
      return NextResponse.json({ detail: "NIS wajib diisi" }, { status: 400 })
    }

    const data = await SppService.getStudentPaymentStatus(nis)
    if (!data) {
      return NextResponse.json({ detail: "Siswa tidak ditemukan" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    console.error("GET /api/public/status-pembayaran/[nis] error:", error)
    return NextResponse.json({ detail: "Gagal memuat status pembayaran siswa" }, { status: 500 })
  }
}
