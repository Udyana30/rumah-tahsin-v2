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
    
    // We update using updatePendaftarStatus or attachBukti depending on slug. 
    // Since the admin doesn't need to specify a class slug, let's find the pendaftar's class slug first!
    const detail = await RegistrationService.getPendaftarDetail(id)
    if (!detail) {
      return NextResponse.json({ detail: "Pendaftar tidak ditemukan" }, { status: 404 })
    }

    const result = await RegistrationService.attachBuktiPendaftar(detail.kelas_slug, id, body.buktiPath || body.bukti_path || "")
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
