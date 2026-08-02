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

    if (session.user.role !== "admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { nis } = await params
    const body = await req.json()
    const result = await StudentService.updateSiswaStatus(nis, body.status)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
