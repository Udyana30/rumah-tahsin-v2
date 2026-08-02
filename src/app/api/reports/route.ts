import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { ReportService } from "@/features/reports/services/report.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const bulanAwal = searchParams.get("bulanAwal") || "Jan"
    const bulanAkhir = searchParams.get("bulanAkhir") || "Des"
    const kelas = searchParams.get("kelas") || "semua"
    const kelompok = searchParams.get("kelompok") || "semua"
    const tahunStr = searchParams.get("tahun")
    const tahun = tahunStr ? parseInt(tahunStr, 10) : new Date().getFullYear()

    const data = await ReportService.getReportData({
      bulanAwal,
      bulanAkhir,
      kelas,
      kelompok,
      tahun
    })

    return NextResponse.json(data)
  } catch (error: any) {
    console.error("CRITICAL ERROR IN /api/reports:", error)
    return NextResponse.json({ detail: error.message || "Internal server error", stack: error.stack }, { status: 500 })
  }
}
