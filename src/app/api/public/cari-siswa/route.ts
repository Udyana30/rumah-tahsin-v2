import { NextRequest, NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const kelasId = body.kelas_id || body.kelasId || ""
    const kelompokId = body.kelompok_id || body.kelompokId || ""
    const query = body.nama || body.query || ""

    const students = await SppService.searchStudents({ kelasId, kelompokId, query })
    return NextResponse.json(students)
  } catch (error: any) {
    console.error("POST /api/public/cari-siswa error:", error)
    return NextResponse.json({ detail: "Gagal memuat pencarian siswa" }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const kelasId = searchParams.get("kelasId") || searchParams.get("kelas_id") || ""
    const kelompokId = searchParams.get("kelompokId") || searchParams.get("kelompok_id") || ""
    const query = searchParams.get("query") || searchParams.get("nama") || ""

    const students = await SppService.searchStudents({ kelasId, kelompokId, query })
    return NextResponse.json(students)
  } catch (error: any) {
    console.error("GET /api/public/cari-siswa error:", error)
    return NextResponse.json({ detail: "Gagal memuat pencarian siswa" }, { status: 500 })
  }
}
