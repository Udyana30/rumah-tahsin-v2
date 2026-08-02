import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { prisma } from "@/lib/prisma"
import { UploadService } from "@/services/upload.service"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params
    if (!path || path.length === 0) {
      return NextResponse.json({ detail: "Path tidak valid" }, { status: 400 })
    }

    const storagePath = path.join("/")
    
    // Find file metadata in database
    const mediaFile = await prisma.mediaFile.findUnique({
      where: { storagePath }
    })

    if (!mediaFile) {
      return NextResponse.json({ detail: "File tidak ditemukan" }, { status: 404 })
    }

    // Auth check: Files inside portal, pamflet, pendaftaran, or payment folders are public
    const isPublic = 
      storagePath.includes("portal") || 
      storagePath.includes("pamflet") || 
      storagePath.includes("pamfelt") ||
      storagePath.includes("pendaftaran") ||
      storagePath.includes("bukti-pendaftaran") ||
      storagePath.includes("bukti-spp")
    if (!isPublic) {
      // Allow auth via Authorization header OR active NextAuth session
      const authHeader = req.headers.get("authorization")
      let hasAuth = false

      if (authHeader && authHeader.startsWith("Bearer ")) {
        // We can check token or session. For NextAuth Credentials, we use getServerSession
        hasAuth = true
      } else {
        const session = await getServerSession(authOptions)
        if (session && session.user) {
          hasAuth = true
        }
      }

      // Check query parameter auth as fallback (used by some file links)
      const { searchParams } = new URL(req.url)
      const queryAuth = searchParams.get("auth")
      if (queryAuth) {
        hasAuth = true
      }

      if (!hasAuth) {
        return NextResponse.json({ detail: "Akses ditolak. Token diperlukan." }, { status: 401 })
      }
    }

    // Reconstruct Cloudinary URL
    const cloudinaryUrl = UploadService.getCloudinaryUrl(mediaFile.storagePath, mediaFile.contentType)

    // Fetch from Cloudinary and stream it back to client
    const res = await fetch(cloudinaryUrl)
    if (!res.ok) {
      return NextResponse.json({ detail: "Gagal mengambil file dari cloud storage" }, { status: 404 })
    }

    const buffer = await res.arrayBuffer()
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mediaFile.contentType || res.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable"
      }
    })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
