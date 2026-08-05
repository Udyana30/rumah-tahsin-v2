import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { PaymentService } from "@/features/payment/services/payment.service"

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
    let body = { catatan: "" }
    try {
      body = await req.json()
    } catch {
      // Empty or invalid body is allowed
    }

    const updated = await PaymentService.validatePayment(id, {
      catatan: body.catatan || "",
      performedByName: session.user.name || "Admin",
      performedByEmail: session.user.email || ""
    })

    return NextResponse.json({ ok: true, payment: updated })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
