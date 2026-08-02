import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ detail: "Unauthorized" }, { status: 401 })
    }

    const [pendingPayments, pendingRegistrations, activePeriode] = await Promise.all([
      prisma.pembayaran.count({ where: { status: "Menunggu" } }),
      prisma.pendaftarDinamis.count({ where: { status: "Menunggu_Verifikasi" } }),
      prisma.periodePendaftaran.findFirst({ where: { aktif: true }, select: { nama: true } }),
    ])

    return NextResponse.json({
      pendingPayments,
      pendingRegistrations,
      activePeriod: activePeriode?.nama ?? null,
    })
  } catch (error: any) {
    return NextResponse.json(
      { detail: error.message || "Internal server error" },
      { status: 500 }
    )
  }
}
