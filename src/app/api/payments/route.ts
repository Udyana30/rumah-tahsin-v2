import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { PaymentService } from "@/features/payment/services/payment.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const pageStr = searchParams.get("page")
    const limitStr = searchParams.get("limit")
    const status = searchParams.get("status") || undefined
    const nis = searchParams.get("nis") || undefined
    const q = searchParams.get("q") || undefined
    const kelasId = searchParams.get("kelas") || undefined
    const kelompokId = searchParams.get("kelompok") || undefined
    const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc"

    const page = pageStr ? parseInt(pageStr, 10) : 1
    const limit = limitStr ? parseInt(limitStr, 10) : 30

    const data = await PaymentService.listPayments({
      page,
      limit,
      status,
      nis,
      q,
      kelasId,
      kelompokId,
      sortOrder
    })
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    
    if (!body.nis || !body.total || !body.buktiPath || !body.bulan || !Array.isArray(body.bulan)) {
      return NextResponse.json({ detail: "Data tidak lengkap" }, { status: 400 })
    }

    const result = await PaymentService.createPortalPayment({
      nis: body.nis,
      bulan: body.bulan,
      total: parseInt(body.total, 10),
      buktiPath: body.buktiPath,
      pengirim: body.pengirim || "",
      catatan: body.catatan || ""
    })

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
