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
    const body = await req.json().catch(() => ({}))
    const isCancel = body.cancel === true

    const result = await RegistrationService.updatePendaftarStatus(id, {
      status: isCancel ? "cancel-follow-up" : "follow-up",
      performedByName: session.user.name || session.user.email || "Admin"
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("[FollowUp API Error]:", error)
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
