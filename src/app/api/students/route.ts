import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { StudentService } from "@/features/student/services/student.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const q = searchParams.get("q") || undefined
    const kelas = searchParams.get("kelas") || undefined
    const status = searchParams.get("status") || undefined

    const data = await StudentService.listSiswa({ q, kelas, status })
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const body = await req.json()
    const data = await StudentService.createSiswa(body)
    return NextResponse.json({ ok: true, nis: data.nis })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
