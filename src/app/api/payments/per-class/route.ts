import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { PaymentService } from "@/features/payment/services/payment.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const kelas = searchParams.get("kelas") || undefined
    const kelompok = searchParams.get("kelompok") || undefined
    const periode = searchParams.get("periode") || undefined
    const tahunStr = searchParams.get("tahun")
    const tahun = tahunStr ? parseInt(tahunStr, 10) : undefined

    const data = await PaymentService.pembayaranPerKelas(kelas, tahun, kelompok, periode)
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
