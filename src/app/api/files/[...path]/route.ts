import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"

const PUBLIC_PATH_SEGMENTS = [
  "portal",
  "pamflet",
  "pamfelt",
  "pendaftaran",
  "bukti-pendaftaran",
  "bukti-spp",
  "lampiran-formulir",
  "payment",
  "pembayaran",
]

function isValidStoragePath(storagePath: string): boolean {
  if (!storagePath) return false
  if (storagePath.includes("..") || storagePath.includes("\\") || storagePath.startsWith("/")) {
    return false
  }
  return true
}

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
    if (!isValidStoragePath(storagePath)) {
      return NextResponse.json({ detail: "Path tidak valid" }, { status: 400 })
    }

    // Auth check: public portal/pamflet/registration/SPP folder segments skip session check
    const pathSegments = storagePath.split("/")
    const isPublic = PUBLIC_PATH_SEGMENTS.some((segment) =>
      pathSegments.includes(segment)
    )
    if (!isPublic) {
      const authHeader = req.headers.get("authorization")
      const { searchParams } = new URL(req.url)
      const queryAuth = searchParams.get("auth")

      let hasAuth = Boolean(
        (authHeader && authHeader.startsWith("Bearer ")) || queryAuth
      )

      if (!hasAuth) {
        const session = await getServerSession(authOptions)
        if (session?.user) {
          hasAuth = true
        }
      }

      if (!hasAuth) {
        return NextResponse.json({ detail: "Akses ditolak. Token diperlukan." }, { status: 401 })
      }
    }

    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    if (!cloudName) {
      return NextResponse.json(
        { detail: "Konfigurasi cloud storage belum tersedia" },
        { status: 500 }
      )
    }

    const ext = storagePath.split(".").pop()?.toLowerCase() || ""
    const isPdf = ext === "pdf"
    const resourceType = isPdf ? "raw" : "image"
    const encodedPath = storagePath
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/")

    // Direct CDN Redirect (HTTP 307): zero VPS RAM buffering, zero outbound socket exhaustion, zero DB hits
    const cloudinaryUrl = isPdf
      ? `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${encodedPath}`
      : `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/f_auto,q_auto/${encodedPath}`

    return NextResponse.redirect(cloudinaryUrl, {
      status: 307,
      headers: {
        "Cache-Control": isPublic
          ? "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
          : "private, max-age=3600",
      },
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json(
      { detail: msg },
      { status: 500 }
    )
  }
}
