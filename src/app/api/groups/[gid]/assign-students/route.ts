import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { GroupService } from "@/features/group/services/group.service"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { gid } = await params
    const body = await req.json()
    const { student_nises } = body

    if (!Array.isArray(student_nises) || student_nises.length === 0) {
      return NextResponse.json({ detail: "Pilih minimal satu siswa" }, { status: 400 })
    }

    const result = await GroupService.assignStudentsToGroup(gid, student_nises)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
