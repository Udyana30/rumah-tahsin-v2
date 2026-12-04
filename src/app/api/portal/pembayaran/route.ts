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

    const parsedTotal = Number(total)
    if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
      return NextResponse.json({ detail: "Total nominal pembayaran tidak valid" }, { status: 400 })
    }

    const result = await SppService.submitPublicPayment({
      nis,
      bulan,
      total: parsedTotal,
      buktiPath,
      pengirim,
      catatan
    })

    return NextResponse.json(result)
  } catch (error: unknown) {
    console.error("POST /api/portal/pembayaran error:", error)
    const msg = error instanceof Error ? error.message : "Gagal memproses pembayaran SPP"
    const lower = msg.toLowerCase()
    const status = lower.includes("tidak ditemukan")
      ? 404
      : lower.includes("sudah berstatus lunas") || lower.includes("menunggu verifikasi") || lower.includes("duplikat")
        ? 409
        : lower.includes("wajib") || lower.includes("tidak valid") || lower.includes("keluar")
          ? 400
          : 500
    return NextResponse.json({ detail: msg }, { status })
  }
}
