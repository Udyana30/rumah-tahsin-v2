import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { StudentStatusService } from "@/features/student/services/student-status.service"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const { nis } = await params
    const history = await StudentStatusService.getStudentStatusHistory(nis)
    return NextResponse.json({ ok: true, data: history })
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const userName = session?.user?.name || session?.user?.email || "Admin Sistem"
    const { nis } = await params
    const body = await req.json()

    const { status, tanggalMulai, tanggalSelesai, alasan, periods, isEarlyReturn } = body

    if (isEarlyReturn) {
      const record = await StudentStatusService.reactivateStudentEarly(nis, userName)
      return NextResponse.json({ ok: true, data: record })
    }

    // Support batch multi-period leave
    if (Array.isArray(periods) && periods.length > 0) {
      const records = await StudentStatusService.createBatchCutiTransitions(nis, periods, userName)
      return NextResponse.json({ ok: true, data: records })
    }

    if (!status || !tanggalMulai) {
      return NextResponse.json(
        { ok: false, error: "Status dan tanggal mulai wajib diisi" },
        { status: 400 }
      )
    }

    const newRecord = await StudentStatusService.createStatusTransition({
      siswaNis: nis,
      status,
      tanggalMulai,
      tanggalSelesai: tanggalSelesai || null,
      alasan: alasan || null,
      approvedBy: userName
    })

    return NextResponse.json({ ok: true, data: newRecord })
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ nis: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ ok: false, error: "Tidak memiliki akses" }, { status: 401 })
    }

    const { nis } = await params
    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ ok: false, error: "ID riwayat status wajib disertakan" }, { status: 400 })
    }

    const result = await StudentStatusService.deleteStatusTransition(id, nis)
    return NextResponse.json({ ok: true, data: result })
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
}
