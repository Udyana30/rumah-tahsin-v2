import { NextRequest, NextResponse } from "next/server"
import { SppService } from "@/features/spp/services/spp.service"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const forParam = searchParams.get("for")
    const onlyRegistrationActive = forParam !== "spp"

    const data = await SppService.getPublicClasses(onlyRegistrationActive)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error("GET /api/public/kelas error:", error)
    return NextResponse.json({ detail: "Gagal memuat data kelas publik" }, { status: 500 })
  }
}
