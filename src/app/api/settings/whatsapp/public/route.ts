import { NextResponse } from "next/server"
import { WhatsappSettingsService } from "@/features/settings/services/whatsapp-settings.service"

export async function GET() {
  try {
    const data = await WhatsappSettingsService.getPublicWhatsAppSettings()
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
