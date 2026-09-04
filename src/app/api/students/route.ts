import { NextRequest, NextResponse } from "next/server"
import { StudentService } from "@/features/student/services/student.service"
import { authorizeRequest } from "@/utils/auth-utils"

export async function GET(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("student:read")
    if (!authorized) return response!

    const { searchParams } = new URL(req.url)
    const page = searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : undefined
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : undefined
    const q = searchParams.get("q") || undefined
    const kelasId = searchParams.get("kelasId") || searchParams.get("kelas") || undefined
    const kelompokId = searchParams.get("kelompokId") || searchParams.get("kelompok") || undefined
    const status = searchParams.get("status") || undefined
    const periode = searchParams.get("periode") || undefined
    const sortBy = searchParams.get("sortBy") || undefined

    const data = await StudentService.listSiswa({
      page,
      limit,
      q,
      kelasId,
      kelompokId,
      status,
      periode,
      sortBy
    })
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("student:manage")
    if (!authorized) return response!

    const body = await req.json()
    const data = await StudentService.createSiswa(body)
    return NextResponse.json({ ok: true, nis: data.nis })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
