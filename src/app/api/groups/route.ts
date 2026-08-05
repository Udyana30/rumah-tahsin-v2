import { NextRequest, NextResponse } from "next/server"
import { GroupService } from "@/features/group/services/group.service"
import { authorizeRequest } from "@/utils/auth-utils"

export async function GET() {
  try {
    const { authorized, response } = await authorizeRequest("group:read")
    if (!authorized) return response!

    const data = await GroupService.listAllKelompok()
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { authorized, response } = await authorizeRequest("group:manage")
    if (!authorized) return response!

    const body = await req.json()
    const data = await GroupService.createKelompok({
      nama: body.nama,
      deskripsi: body.deskripsi,
      kelasId: body.kelas_id,
      periodeId: body.periode_id ?? body.periodeId,
      jadwal: body.jadwal,
      kapasitas: body.kapasitas,
      prefixNis: body.prefix_nis
    })
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
