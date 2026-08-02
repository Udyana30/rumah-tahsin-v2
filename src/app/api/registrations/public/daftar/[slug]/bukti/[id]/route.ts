import { NextRequest, NextResponse } from "next/server"
import { RegistrationService } from "@/features/registration/services/registration.service"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params
    const body = await req.json()
    const buktiPath = body.buktiPath || body.bukti_path
    
    if (!buktiPath) {
      return NextResponse.json({ detail: "Bukti wajib diunggah" }, { status: 400 })
    }

    const result = await RegistrationService.attachBuktiPendaftar(slug, id, buktiPath)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
