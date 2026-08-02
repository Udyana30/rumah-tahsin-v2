import { NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export async function GET() {
  try {
    const config = await SppService.getPublicWhatsAppConfig()
    return NextResponse.json(config)
  } catch (error: any) {
    console.error("GET /api/public/whatsapp-config error:", error)
    return NextResponse.json({ adminPhone: "6285857831087" })
  }
}
