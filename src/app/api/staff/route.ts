import { NextResponse } from "next/server"
import { StaffService } from "@/features/staff/services/staff.service"
import { authorizeRequest } from "@/utils/auth-utils"

export async function GET() {
  try {
    const { authorized, response } = await authorizeRequest("staff:manage")
    if (!authorized) return response!

    const staffList = await StaffService.listStaff()
    return NextResponse.json({ staff: staffList })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Gagal mengambil data pegawai" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { authorized, response } = await authorizeRequest("staff:manage")
    if (!authorized) return response!

    const body = await req.json()
    const { name, email, username, password, role } = body

    if (!name || !email || !username || !password || !role) {
      return NextResponse.json({ error: "Seluruh bidang bertanda bintang wajib diisi." }, { status: 400 })
    }

    const newStaff = await StaffService.createStaff({ name, email, username, password, role })
    return NextResponse.json({ success: true, staff: newStaff })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Gagal menambahkan pegawai" }, { status: 400 })
  }
}
