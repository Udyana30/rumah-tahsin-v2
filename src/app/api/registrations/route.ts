import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { RegistrationService } from "@/features/registration/services/registration.service"

// GET: List all legacy registrations (Protected: Admin & Bendahara)
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const data = await RegistrationService.listPendaftaranLegacy()
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

// POST: Public submit of legacy registration (Public)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body.nama || !body.kelas || !body.whatsapp) {
      return NextResponse.json({ detail: "Nama, kelas, dan whatsapp wajib diisi" }, { status: 400 })
    }

    const result = await RegistrationService.createPendaftaranLegacy({
      nama: body.nama,
      umur: body.umur ? Number(body.umur) : null,
      kelas: body.kelas,
      whatsapp: body.whatsapp,
      namaOrtu: body.nama_ortu || body.namaOrtu || null,
      alamat: body.alamat || null,
      catatan: body.catatan || null
    })
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
