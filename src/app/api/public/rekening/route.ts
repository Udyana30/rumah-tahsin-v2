import { NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export async function GET() {
  try {
    const rekening = await SppService.getPublicRekening()
    return NextResponse.json({ rekening })
  } catch (error: any) {
    console.error("GET /api/public/rekening error:", error)
    return NextResponse.json({ detail: "Gagal memuat data rekening bank" }, { status: 500 })
  }
}
