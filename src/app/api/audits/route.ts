import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import { AuditService } from "@/features/payment/services/audit.service"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user) {
      return NextResponse.json({ detail: "Sesi habis, silakan login ulang" }, { status: 401 })
    }

    if (session.user.role !== "admin" && session.user.role !== "bendahara" && session.user.role !== "master_admin") {
      return NextResponse.json({ detail: "Akses ditolak" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const pageStr = searchParams.get("page")
    const limitStr = searchParams.get("limit")
    const q = searchParams.get("q") || undefined
    const action = searchParams.get("action") || undefined
    const kelasId = searchParams.get("kelas") || undefined
    const kelompokId = searchParams.get("kelompok") || undefined
    const validator = searchParams.get("validator") || undefined
    const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc"

    const page = pageStr ? parseInt(pageStr, 10) : 1
    const limit = limitStr ? parseInt(limitStr, 10) : 30

    const result = await AuditService.listAuditLogs({
      page,
      limit,
      q,
      action,
      kelasId,
      kelompokId,
      validator,
      sortOrder
    })

    // Format logs structure to match the frontend expectations
    const formatted = result.logs.map((log) => {
      const p = log.pembayaran
      const studentName = p?.siswa?.nama || p?.pengirim || (log.nis ? `Siswa (${log.nis})` : "Siswa")
      return {
        id: log.id,
        action: log.action,
        trx_id: log.pembayaranId,
        nis: log.nis || p?.nis || p?.siswa?.nis,
        nama: studentName,
        total: p?.total || 0,
        by: log.performedByName,
        by_email: log.performedByEmail,
        catatan: log.catatan,
        created_at: log.createdAt,
        corrected: log.corrected,
        corrected_by: log.correctedBy,
        correction_reason: log.correctionReason,
        corrected_at: log.correctedAt,
        kelas: p?.siswa?.siswaKelas?.[0]?.kelas?.nama || null,
        kelompok: p?.siswa?.siswaKelompok?.[0]?.kelompok?.nama || null,
        siswa: p?.siswa || null,
        pembayaran_detail: p ? {
          id: p.id,
          nis: p.nis,
          total: p.total,
          keterangan: p.keterangan,
          tanggal: p.tanggal,
          buktiPath: p.buktiPath,
          pengirim: p.pengirim,
          catatan: p.catatan,
          status: p.status,
          validated_by: p.validatedBy,
          validated_at: p.validatedAt,
          rejected_by: p.rejectedBy,
          rejected_at: p.rejectedAt,
          created_at: p.createdAt,
          updated_at: p.updatedAt,
          detailPembayaran: p.detailPembayaran,
          siswa: p.siswa
        } : null
      }
    })

    return NextResponse.json({
      logs: formatted,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages
    })
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
