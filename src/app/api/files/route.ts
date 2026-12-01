import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { MAX_UPLOAD_SIZE_BYTES, UploadService } from "@/services/upload.service"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const isStaff = Boolean(
      session?.user &&
        (session.user.role === "admin" ||
          session.user.role === "bendahara" ||
          session.user.role === "master_admin")
    )

    const { searchParams } = new URL(req.url)
    const formData = await req.formData()
    const file = formData.get("file") as File | null

    const type = (formData.get("type") as string | null) || searchParams.get("type") || "portal"
    const kelasSlug =
      (formData.get("kelasSlug") as string | null) ||
      searchParams.get("kelasSlug") ||
      searchParams.get("kelas_slug") ||
      undefined
    const kelasName =
      (formData.get("kelas") as string | null) ||
      (formData.get("kelasName") as string | null) ||
      searchParams.get("kelas") ||
      undefined
    const periodeName =
      (formData.get("periode") as string | null) ||
      (formData.get("periodeName") as string | null) ||
      searchParams.get("periode") ||
      undefined
    const registrantId =
      (formData.get("registrantId") as string | null) ||
      searchParams.get("registrantId") ||
      searchParams.get("registrant_id") ||
      undefined
    const siswaId =
      (formData.get("siswaId") as string | null) ||
      searchParams.get("siswaId") ||
      searchParams.get("siswa_id") ||
      undefined
    const identifier =
      (formData.get("identifier") as string | null) ||
      searchParams.get("identifier") ||
      undefined

    if (!file) {
      return NextResponse.json(
        { detail: "File tidak ditemukan dalam form data" },
        { status: 400 }
      )
    }

    const isPublicUpload = UploadService.isPublicUploadType(type)

    if (!isPublicUpload && !isStaff) {
      return NextResponse.json(
        { detail: "Akses ditolak. Sesi tidak valid." },
        { status: 401 }
      )
    }

    // Validate size & extension BEFORE reading file bytes into VPS RAM
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { detail: "File terlalu besar (maksimal 5MB)" },
        { status: 400 }
      )
    }
    UploadService.validateFile(file.name, file.size)

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    let result
    if (isPublicUpload) {
      result = await UploadService.uploadPublicFile({
        fileBuffer: buffer,
        filename: file.name,
        contentType: file.type,
        size: file.size,
        type,
        kelasSlug: kelasSlug || undefined,
        kelasName: kelasName || undefined,
        periodeName: periodeName || undefined,
        registrantId: registrantId || undefined,
        siswaId: siswaId || undefined,
        identifier: identifier || undefined,
      })
    } else {
      result = await UploadService.uploadFile({
        fileBuffer: buffer,
        filename: file.name,
        contentType: file.type,
        size: file.size,
        uploaderEmail: session?.user?.email || undefined,
      })
    }

    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json(
      { detail: msg },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json(
        { detail: "Sesi habis, silakan login ulang" },
        { status: 401 }
      )
    }

    if (
      session.user.role !== "admin" &&
      session.user.role !== "bendahara" &&
      session.user.role !== "master_admin"
    ) {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const path = searchParams.get("path")

    if (!path) {
      return NextResponse.json(
        { detail: "Parameter 'path' wajib diisi" },
        { status: 400 }
      )
    }

    const result = await UploadService.deleteFile(path)
    return NextResponse.json(result)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json(
      { detail: msg },
      { status: 500 }
    )
  }
}
