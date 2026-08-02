import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { ClassService } from "@/features/class/services/class.service"
import { requireAdmin, requireAdminOrBendahara } from "@/utils/auth-utils"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ kid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const { kid } = await params
    const data = await ClassService.getKelasById(kid)
    if (!data) {
      return NextResponse.json({ detail: "Kelas tidak ditemukan" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ kid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const { kid } = await params
    const body = await req.json()
    const data = await ClassService.updateKelas(kid, body)
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ kid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdmin(session)
    if (err) return err

    const { kid } = await params
    await ClassService.deleteKelas(kid)
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
