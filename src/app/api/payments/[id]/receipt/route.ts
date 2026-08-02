import { NextRequest, NextResponse } from "next/server"
import { PaymentService } from "@/features/payment/services/payment.service"
import { RegistrationService } from "@/features/registration/services/registration.service"
import { ReportService } from "@/services/report.service"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (id.startsWith("TRX-")) {
      // 1. SPP Payment Receipt
      const pay = await PaymentService.getPaymentDetail(id)
      if (!pay) {
        return NextResponse.json({ detail: "Transaksi tidak ditemukan" }, { status: 404 })
      }

      if (pay.status !== "Tervalidasi") {
        return NextResponse.json({ detail: "Transaksi belum divalidasi oleh bendahara" }, { status: 400 })
      }

      const studentKelas = pay.siswa?.siswaKelas?.[0]?.kelasId 
        ? (await prisma.kelas.findUnique({ where: { id: pay.siswa.siswaKelas[0].kelasId } }))?.nama 
        : ""

      const items = pay.detailPembayaran.map((d) => ({
        description: d.item,
        amount: d.nominal
      }))

      const pdfBuffer = await ReportService.generateReceipt({
        type: "spp",
        id: pay.id,
        name: pay.siswa?.nama || pay.pengirim || "Siswa",
        identifier: pay.nis,
        className: studentKelas || "—",
        date: pay.validatedAt || pay.tanggal,
        total: pay.total,
        items,
        notes: pay.catatan,
        validatorName: pay.validatedBy || "Bendahara"
      })

      return new NextResponse(new Uint8Array(pdfBuffer), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="Kuitansi-SPP-${pay.id}.pdf"`
        }
      })
    } else if (id.startsWith("PD-")) {
      // 2. Registration Payment Receipt
      const pendaftar = await RegistrationService.getPendaftarDetail(id)
      if (pendaftar) {
        if (pendaftar.status !== "Disetujui" && pendaftar.status !== "Siswa_Aktif") {
          return NextResponse.json({ detail: "Pendaftaran belum disetujui oleh admin" }, { status: 400 })
        }

        // Resolve applicant name from formData heuristics
        let applicantName = ""
        const formData = pendaftar.formData as any
        if (formData) {
          for (const key of Object.keys(formData)) {
            if (key.toLowerCase().includes("nama")) {
              applicantName = String(formData[key])
              break
            }
          }
        }
        if (!applicantName) {
          applicantName = "Pendaftar Baru"
        }

        const items = [
          {
            description: `Biaya Pendaftaran Kelas ${pendaftar.kelas_nama}`,
            amount: pendaftar.biaya
          }
        ]

        const pdfBuffer = await ReportService.generateReceipt({
          type: "registration",
          id: pendaftar.id,
          name: applicantName,
          identifier: pendaftar.id,
          className: pendaftar.kelas_nama,
          date: pendaftar.approved_at || pendaftar.created_at,
          total: pendaftar.biaya,
          items,
          notes: pendaftar.revisi_catatan,
          validatorName: pendaftar.approved_by || "Admin"
        })

        return new NextResponse(new Uint8Array(pdfBuffer), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="Kuitansi-Pendaftaran-${pendaftar.id}.pdf"`
          }
        })
      }

      // Check in Legacy Registrations
      const legacyList = await prisma.pendaftaranLegacy.findMany({
        where: { id }
      })
      const legacyPendaftar = legacyList[0]
      if (legacyPendaftar) {
        if (legacyPendaftar.status !== "Disetujui") {
          return NextResponse.json({ detail: "Pendaftaran belum disetujui oleh admin" }, { status: 400 })
        }

        const matchedClass = await prisma.kelas.findFirst({
          where: { nama: { contains: legacyPendaftar.kelas, mode: "insensitive" } }
        })
        const cost = matchedClass?.biaya || 150000

        const items = [
          {
            description: `Biaya Pendaftaran Kelas ${legacyPendaftar.kelas}`,
            amount: cost
          }
        ]

        const pdfBuffer = await ReportService.generateReceipt({
          type: "registration",
          id: legacyPendaftar.id,
          name: legacyPendaftar.nama,
          identifier: legacyPendaftar.id,
          className: legacyPendaftar.kelas,
          date: legacyPendaftar.approvedAt || legacyPendaftar.createdAt,
          total: cost,
          items,
          notes: legacyPendaftar.catatan,
          validatorName: "Admin"
        })

        return new NextResponse(new Uint8Array(pdfBuffer), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="Kuitansi-Pendaftaran-Legacy-${legacyPendaftar.id}.pdf"`
          }
        })
      }

      return NextResponse.json({ detail: "Transaksi tidak ditemukan" }, { status: 404 })
    } else {
      return NextResponse.json({ detail: "Format ID transaksi tidak valid" }, { status: 400 })
    }
  } catch (error: any) {
    return NextResponse.json({ detail: error.message || "Internal server error" }, { status: 500 })
  }
}
