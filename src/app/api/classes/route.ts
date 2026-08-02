import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { ClassService } from "@/features/class/services/class.service"
import { requireAdminOrBendahara } from "@/utils/auth-utils"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const data = await ClassService.listKelas()
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const body = await req.json()
    const data = await ClassService.createKelas(body)
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
