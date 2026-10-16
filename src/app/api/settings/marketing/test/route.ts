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

    const origin = req.headers.get("origin")
    const referer = req.headers.get("referer")
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host")
    const forwardedProto = req.headers.get("x-forwarded-proto") || "https"

    let siteUrl = "https://rumahtahsinalfatih.com"
    if (origin && !origin.includes("localhost")) {
      siteUrl = origin
    } else if (referer && !referer.includes("localhost")) {
      try {
        siteUrl = new URL(referer).origin
      } catch {}
    } else if (forwardedHost && !forwardedHost.includes("localhost")) {
      siteUrl = `${forwardedProto}://${forwardedHost}`
    } else if (process.env.NEXTAUTH_URL && !process.env.NEXTAUTH_URL.includes("localhost")) {
      siteUrl = process.env.NEXTAUTH_URL.replace(/\/$/, "")
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      undefined

    const success = await MetaCapiService.sendEvent(
      {
        eventName: "PageView",
        eventId: `test-${Date.now()}`,
        eventSourceUrl: `${siteUrl}/dashboard/settings`,
        userData: {
          clientIp: clientIp && !clientIp.startsWith("127.") && clientIp !== "::1" ? clientIp : undefined,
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
