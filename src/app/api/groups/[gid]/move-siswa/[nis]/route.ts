import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { GroupService } from "@/features/group/services/group.service"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gid: string; nis: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { gid, nis } = await params
    const body = await req.json()
    await GroupService.moveSiswaKelompok(gid, body.target_kelompok_id, nis)
    return NextResponse.json({ status: "success" })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
