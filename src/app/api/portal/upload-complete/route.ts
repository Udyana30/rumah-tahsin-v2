import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { UploadService } from "@/services/upload.service"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const storagePath = typeof body.storagePath === "string" ? body.storagePath : ""
    const originalFilename =
      typeof body.originalFilename === "string" ? body.originalFilename : "file"
    const contentType =
      typeof body.contentType === "string"
        ? body.contentType
        : "application/octet-stream"
    const size = typeof body.size === "number" ? body.size : 0
    const viaPortal = body.viaPortal !== false

    if (!storagePath) {
      return NextResponse.json(
        { detail: "storagePath wajib disertakan" },
        { status: 400 }
      )
    }

    const session = await getServerSession(authOptions)
    const isStaff = Boolean(
      session?.user &&
        (session.user.role === "admin" ||
          session.user.role === "bendahara" ||
          session.user.role === "master_admin")
    )

    if (!viaPortal && !isStaff) {
      return NextResponse.json(
        { detail: "Akses ditolak. Sesi tidak valid." },
        { status: 401 }
      )
    }

    const record = await UploadService.registerMediaRecord({
      storagePath,
      originalFilename,
      contentType,
      size: Math.max(0, size),
      uploaderEmail: session?.user?.email || undefined,
      viaPortal,
    })

    return NextResponse.json(record)
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal mencatat metadata media"
    return NextResponse.json(
      { detail: msg },
      { status: 400 }
    )
  }
}
