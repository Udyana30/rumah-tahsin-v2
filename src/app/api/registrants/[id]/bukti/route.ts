import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { RegistrationService } from "@/features/registration/services/registration.service"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()
    const buktiPath = body.buktiPath || body.bukti_path || ""

    const detail = await RegistrationService.getPendaftarDetail(id)
    if (!detail) {
      return NextResponse.json({ detail: "Pendaftar tidak ditemukan" }, { status: 404 })
    }

    if (body.preserveStatus) {
      const updated = await RegistrationService.replaceBuktiPendaftarAdmin(id, buktiPath, true)
      return NextResponse.json({ ok: true, data: updated })
    }

    const result = await RegistrationService.attachBuktiPendaftar(detail.kelas_slug, id, buktiPath)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
