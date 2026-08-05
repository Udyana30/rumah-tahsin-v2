import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { WhatsappSettingsService } from "@/features/settings/services/whatsapp-settings.service"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const data = await WhatsappSettingsService.getWhatsAppSettings()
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

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const body = await req.json()
    const result = await WhatsappSettingsService.saveWhatsAppSettings({
      adminPhone: body.admin_phone || body.adminPhone || "",
      templates: body.templates || {}
    })
    return NextResponse.json({ status: "success", config: result })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
