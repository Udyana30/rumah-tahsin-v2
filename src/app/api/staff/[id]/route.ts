import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { StaffService } from "@/features/staff/services/staff.service"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "master_admin") {
      return NextResponse.json({ error: "Akses ditolak: Hanya Master Admin yang diizinkan." }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()
    const updated = await StaffService.updateStaff(id, body)

    return NextResponse.json({ success: true, staff: updated })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Gagal memperbarui pegawai" }, { status: 400 })
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "master_admin") {
      return NextResponse.json({ error: "Akses ditolak: Hanya Master Admin yang diizinkan." }, { status: 403 })
    }

    const { id } = await params
    const updated = await StaffService.toggleStatus(id)

    return NextResponse.json({ success: true, staff: updated })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Gagal mengubah status keaktifan" }, { status: 400 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== "master_admin") {
      return NextResponse.json({ error: "Akses ditolak: Hanya Master Admin yang diizinkan." }, { status: 403 })
    }

    const { id } = await params
    await StaffService.deleteStaff(id)

    return NextResponse.json({ success: true, message: "Akun pegawai berhasil dihapus." })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Gagal menghapus pegawai" }, { status: 400 })
  }
}
