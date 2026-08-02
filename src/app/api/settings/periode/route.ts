import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { PeriodeSettingsService } from "@/features/settings/services/periode-settings.service"
import { requireAdmin, requireAdminOrBendahara } from "@/utils/auth-utils"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdminOrBendahara(session)
    if (err) return err

    const periode = await PeriodeSettingsService.listPeriode()
    return NextResponse.json({ periode })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdmin(session)
    if (err) return err

    const body = await req.json()
    const created = await PeriodeSettingsService.createPeriode({
      nama: body.nama || "",
      tanggalMulai: body.tanggalMulai ?? body.tanggal_mulai,
      tanggalSelesai: body.tanggalSelesai ?? body.tanggal_selesai,
      tanggalTemuPerdana: body.tanggalTemuPerdana ?? body.tanggal_temu_perdana,
      tanggalKelasPerdana: body.tanggalKelasPerdana ?? body.tanggal_kelas_perdana,
      bulanMulaiSpp: body.bulanMulaiSpp ?? body.bulan_mulai_spp,
      aktif: body.aktif ?? false,
    })
    return NextResponse.json({ periode: created }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdmin(session)
    if (err) return err

    const body = await req.json()
    if (!body.id) {
      return NextResponse.json({ detail: "ID periode wajib disertakan" }, { status: 400 })
    }

    const updated = await PeriodeSettingsService.updatePeriode(body.id, {
      nama: body.nama,
      tanggalMulai: body.tanggalMulai ?? body.tanggal_mulai,
      tanggalSelesai: body.tanggalSelesai ?? body.tanggal_selesai,
      tanggalTemuPerdana: body.tanggalTemuPerdana ?? body.tanggal_temu_perdana,
      tanggalKelasPerdana: body.tanggalKelasPerdana ?? body.tanggal_kelas_perdana,
      bulanMulaiSpp: body.bulanMulaiSpp ?? body.bulan_mulai_spp,
      aktif: body.aktif,
    })
    return NextResponse.json({ periode: updated })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const err = requireAdmin(session)
    if (err) return err

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")
    if (!id) {
      return NextResponse.json({ detail: "Parameter id wajib disertakan" }, { status: 400 })
    }

    await PeriodeSettingsService.deletePeriode(id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 400 })
  }
}
