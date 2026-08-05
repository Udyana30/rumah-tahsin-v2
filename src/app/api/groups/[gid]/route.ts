import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { GroupService } from "@/features/group/services/group.service"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ gid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    const { gid } = await params
    const data = await GroupService.getKelompokDetail(gid)
    if (!data) {
      return NextResponse.json({ detail: "Kelompok belajar tidak ditemukan" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ gid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { gid } = await params
    const body = await req.json()
    const data = await GroupService.updateKelompok(gid, {
      nama: body.nama,
      deskripsi: body.deskripsi,
      kelasId: body.kelas_id,
      periodeId: body.periode_id ?? body.periodeId,
      jadwal: body.jadwal,
      kapasitas: body.kapasitas,
      prefixNis: body.prefix_nis
    })
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ gid: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { gid } = await params
    await GroupService.deleteKelompok(gid)
    return NextResponse.json({ status: "success" })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
