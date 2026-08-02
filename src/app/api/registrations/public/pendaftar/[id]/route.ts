import { NextRequest, NextResponse } from "next/server"
import { RegistrationService } from "@/features/registration/services/registration.service"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await RegistrationService.getPendaftarDetail(id)
    if (!data) {
      return NextResponse.json({ detail: "Data pendaftaran tidak ditemukan" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
