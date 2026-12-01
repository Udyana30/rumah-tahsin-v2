import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { UploadService } from "@/services/upload.service"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const filename = typeof body.filename === "string" ? body.filename : ""
    const contentType =
      typeof body.contentType === "string" ? body.contentType : "application/octet-stream"
    const size = typeof body.size === "number" ? body.size : 0
    const type = typeof body.type === "string" && body.type ? body.type : "portal"

    if (!filename || size <= 0) {
      return NextResponse.json(
        { detail: "Metadata berkas tidak lengkap (filename dan size wajib diisi)" },
        { status: 400 }
      )
    }

    const isPublicUpload = UploadService.isPublicUploadType(type)
    const session = await getServerSession(authOptions)
    const isStaff = Boolean(
      session?.user &&
        (session.user.role === "admin" ||
          session.user.role === "bendahara" ||
          session.user.role === "master_admin")
    )

    if (!isPublicUpload && !isStaff) {
      return NextResponse.json(
        { detail: "Akses ditolak. Sesi tidak valid." },
        { status: 401 }
      )
    }

    const nomorPendaftaran =
      typeof body.nomorPendaftaran === "string" ? body.nomorPendaftaran : undefined
    const registrantId =
      nomorPendaftaran ||
      (typeof body.pendaftarId === "string" ? body.pendaftarId : undefined) ||
      (typeof body.registrantId === "string" ? body.registrantId : undefined)

    const signaturePayload = await UploadService.createUploadSignature({
      filename,
      contentType,
      size,
      type,
      kelasSlug: typeof body.kelasSlug === "string" ? body.kelasSlug : undefined,
      kelasName:
        (typeof body.kelas === "string" ? body.kelas : undefined) ||
        (typeof body.kelasName === "string" ? body.kelasName : undefined),
      kelompokName:
        (typeof body.kelompok === "string" ? body.kelompok : undefined) ||
        (typeof body.kelompokName === "string" ? body.kelompokName : undefined),
      siswaName:
        (typeof body.nama === "string" ? body.nama : undefined) ||
        (typeof body.siswaName === "string" ? body.siswaName : undefined),
      periodeName:
        (typeof body.periode === "string" ? body.periode : undefined) ||
        (typeof body.periodeName === "string" ? body.periodeName : undefined),
      registrantId,
      siswaId: typeof body.siswaId === "string" ? body.siswaId : undefined,
      identifier:
        (typeof body.nis === "string" ? body.nis : undefined) ||
        (typeof body.identifier === "string" ? body.identifier : undefined),
      uploaderEmail: session?.user?.email || undefined,
    })

    return NextResponse.json(signaturePayload)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal membuat signature upload"
    const lower = msg.toLowerCase()
    const isNotFound =
      lower.includes("tidak ditemukan") ||
      lower.includes("dihapus") ||
      lower.includes("kadaluarsa")
    const isValidation =
      lower.includes("format file") ||
      lower.includes("terlalu besar") ||
      lower.includes("wajib")

    const status = isNotFound ? 404 : isValidation ? 400 : 500
    return NextResponse.json({ detail: msg }, { status })
  }
}
