import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { AuditService } from "@/features/payment/services/audit.service"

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

    const newStatus = body.new_status || body.newStatus
    const alasan = body.alasan || body.catatan || ""

    if (!newStatus || !alasan) {
      return NextResponse.json({ detail: "Status baru dan alasan koreksi wajib diisi" }, { status: 400 })
    }

    const result = await AuditService.correctAuditStatus(id, {
      newStatus,
      alasan,
      performedByName: session.user.name || "Admin"
    })

    return NextResponse.json({ ok: true, auditLog: result })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
