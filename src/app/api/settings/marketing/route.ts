import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { MetaCapiService } from "@/features/marketing/services/meta-capi.service"

export const dynamic = "force-dynamic"

// GET: Ambil setting Meta Ads untuk admin
export async function GET() {
  try {
    const settings = await MetaCapiService.getSettings()
    return NextResponse.json(settings)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Simpan setting Meta Ads
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { pixelId, capiToken, testEventCode, enabled } = body

    const keysToUpsert = [
      { key: "meta_pixel_id", value: String(pixelId || "").trim() },
      { key: "meta_capi_token", value: String(capiToken || "").trim() },
      { key: "meta_test_event_code", value: String(testEventCode || "").trim() },
      { key: "meta_enabled", value: enabled ? "true" : "false" },
    ]

    for (const item of keysToUpsert) {
      await prisma.systemSetting.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value },
      })
    }

    return NextResponse.json({ ok: true, message: "Setting Meta Ads berhasil disimpan" })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
