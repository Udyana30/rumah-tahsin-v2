import { NextResponse } from "next/server"
import { MetaCapiService } from "@/features/marketing/services/meta-capi.service"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const { pixelId, enabled } = await MetaCapiService.getSettings()
    return NextResponse.json({
      pixelId: enabled ? pixelId : "",
      enabled,
    })
  } catch {
    return NextResponse.json({ pixelId: "", enabled: false })
  }
}
