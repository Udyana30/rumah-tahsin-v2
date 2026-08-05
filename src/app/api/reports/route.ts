import { NextRequest, NextResponse } from "next/server"
import { ReportService } from "@/features/reports/services/report.service"
import { authorizeRequest } from "@/utils/auth-utils"

export async function GET(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("report:view")
    if (!authorized) return response!

    const { searchParams } = new URL(req.url)
    const bulanAwal = searchParams.get("bulanAwal") || "Jan"
    const bulanAkhir = searchParams.get("bulanAkhir") || "Des"
    const kelas = searchParams.get("kelas") || "semua"
    const kelompok = searchParams.get("kelompok") || "semua"
    const tahunStr = searchParams.get("tahun")
    const tahun: number | "semua" = tahunStr === "semua" ? "semua" : (tahunStr ? parseInt(tahunStr, 10) : new Date().getFullYear())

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
