import { NextRequest, NextResponse } from "next/server"
import { MetaCapiService } from "@/features/marketing/services/meta-capi.service"

export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { pixelId, capiToken, testEventCode } = body

    if (!pixelId || !capiToken) {
      return NextResponse.json(
        { error: "Pixel ID dan Access Token wajib diisi untuk melakukan pengujian" },
        { status: 400 }
      )
    }

    const success = await MetaCapiService.sendEvent(
      {
        eventName: "PageView",
        eventId: `test-${Date.now()}`,
        eventSourceUrl: req.url,
        userData: {
          clientIp: "127.0.0.1",
          userAgent: req.headers.get("user-agent") || "SIM-Rumah-Tahsin-Tester",
        },
        customData: {
          contentName: "Uji Koneksi Meta CAPI",
          testMode: true,
        },
      },
      { pixelId, capiToken, testEventCode }
    )

    if (success) {
      return NextResponse.json({ ok: true, message: "Event uji coba berhasil dikirim ke Meta CAPI" })
    } else {
      return NextResponse.json({ ok: false, error: "Meta API menolak atau terjadi masalah jaringan" }, { status: 400 })
    }
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
}
