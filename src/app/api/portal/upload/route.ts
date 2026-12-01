import { NextRequest, NextResponse } from "next/server"
import { MAX_UPLOAD_SIZE_BYTES, UploadService } from "@/services/upload.service"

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
    const registrantId =
      nomorPendaftaran ||
      (formData.get("pendaftarId") as string | null) ||
      (formData.get("registrantId") as string | null)

    if (!type) {
      if (nis && !registrantId) {
        type = "spp"
      } else {
        type = "pendaftaran"
      }
    }

    if (!file) {
      return NextResponse.json(
        { detail: "File bukti transfer wajib diunggah" },
        { status: 400 }
      )
    }

    // Validate size & extension BEFORE buffering file bytes into VPS RAM
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { detail: "File terlalu besar (maksimal 5MB)" },
        { status: 400 }
      )
    }
    UploadService.validateFile(file.name, file.size)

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
      registrantId: registrantId || undefined,
    })

    return NextResponse.json(result)
  } catch (error: unknown) {
    console.error("POST /api/portal/upload error:", error)
    const msg = error instanceof Error ? error.message : ""
    const lower = msg.toLowerCase()
    const isNotFound =
      lower.includes("tidak ditemukan") ||
      lower.includes("dihapus") ||
      lower.includes("kadaluarsa")
    const isValidation =
      lower.includes("format file") ||
      lower.includes("terlalu besar") ||
      lower.includes("wajib")
    return NextResponse.json(
      { detail: msg || "Gagal mengunggah bukti transfer" },
      { status: isNotFound ? 404 : isValidation ? 400 : 500 }
    )
  }
}
