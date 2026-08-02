import { NextRequest, NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { nis, bulan, total, buktiPath, pengirim, catatan } = body

    if (!nis || !bulan || !Array.isArray(bulan) || bulan.length === 0) {
      return NextResponse.json({ detail: "NIS dan daftar bulan SPP wajib diisi" }, { status: 400 })
    }
    if (!buktiPath) {
      return NextResponse.json({ detail: "Bukti transfer wajib diunggah" }, { status: 400 })
    }
    if (!pengirim || pengirim.trim() === "") {
      return NextResponse.json({ detail: "Nama pengirim / pemilik rekening wajib diisi" }, { status: 400 })
    }

    const result = await SppService.submitPublicPayment({
      nis,
      bulan,
      total: total || 0,
      buktiPath,
      pengirim,
      catatan
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("POST /api/portal/pembayaran error:", error)
    return NextResponse.json({ detail: error.message || "Gagal memproses pembayaran SPP" }, { status: 500 })
  }
}
