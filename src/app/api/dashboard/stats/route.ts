import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { DashboardService } from "@/features/dashboard/services/dashboard.service"
import { requireAdminOrBendahara } from "@/utils/auth-utils"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const { searchParams } = new URL(req.url)
    const tahunStr = searchParams.get("tahun")
    const bulan = searchParams.get("bulan") || undefined

    const tahun = tahunStr ? parseInt(tahunStr, 10) : undefined

    const stats = await DashboardService.getStats(tahun, bulan)
    return NextResponse.json(stats)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
