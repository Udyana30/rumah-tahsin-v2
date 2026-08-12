import { NextRequest, NextResponse } from "next/server"
import { UploadService } from "@/services/upload.service"

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const kelas = formData.get("kelas") as string | null
    const kelompok = formData.get("kelompok") as string | null
    const nama = formData.get("nama") as string | null
    const nis = formData.get("nis") as string | null
    let type = formData.get("type") as string | null
    const periode = formData.get("periode") as string | null
    const nomorPendaftaran = formData.get("nomorPendaftaran") as string | null
    const registrantId = nomorPendaftaran || (formData.get("pendaftarId") as string | null) || (formData.get("registrantId") as string | null)

    if (!type) {
      if (nis && !registrantId) {
        type = "spp"
      } else {
        type = "pendaftaran"
      }
    }

    if (!file) {
      return NextResponse.json({ detail: "File bukti transfer wajib diunggah" }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const result = await UploadService.uploadPublicFile({
      fileBuffer: buffer,
      filename: file.name,
      contentType: file.type,
      size: file.size,
      type,
      kelasName: kelas || undefined,
      kelompokName: kelompok || undefined,
      siswaName: nama || undefined,
      periodeName: periode || undefined,
      identifier: nis || undefined,
      registrantId: registrantId || undefined
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("POST /api/portal/upload error:", error)
    const msg = error?.message || ""
    const isNotFound = msg.toLowerCase().includes("tidak ditemukan") || msg.toLowerCase().includes("dihapus") || msg.toLowerCase().includes("kadaluarsa")
    return NextResponse.json({ detail: msg || "Gagal mengunggah bukti transfer" }, { status: isNotFound ? 404 : 500 })
  }
}
