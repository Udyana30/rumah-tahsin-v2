import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const pendaftar = await prisma.pendaftarDinamis.findUnique({
      where: { id }
    })

    if (!pendaftar) {
      return NextResponse.json({ detail: "Pendaftaran tidak ditemukan" }, { status: 404 })
    }

    const baseDate = pendaftar.createdAt || new Date()
    const newExpiry = new Date(baseDate.getTime() + 48 * 60 * 60 * 1000) // 48 hours from created_at

    await prisma.pendaftarDinamis.update({
      where: { id },
      data: {
        deleteMode: "otomatis",
        autoDeleteAt: newExpiry
      }
    })

    return NextResponse.json({ ok: true, new_expiry: newExpiry.toISOString() })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
