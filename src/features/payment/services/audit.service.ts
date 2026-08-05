import { prisma } from "@/lib/prisma"

export class AuditService {
  static async listAuditLogs(limit = 100) {
    return prisma.auditLog.findMany({
      where: {
        OR: [
          { action: { in: ["validate_pembayaran", "reject_pembayaran"] } },
          { pembayaranId: null }
        ]
      },
      include: {
        pembayaran: {
          include: {
            siswa: {
              include: {
                siswaKelas: { include: { kelas: true } },
                siswaKelompok: { include: { kelompok: true } }
              }
            },
            detailPembayaran: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: limit
    })
  }

  static async correctAuditStatus(
    auditId: string,
    body: { newStatus: "Tervalidasi" | "Ditolak"; alasan: string; performedByName: string }
  ) {
    if (body.newStatus !== "Tervalidasi" && body.newStatus !== "Ditolak") {
      throw new Error("Status baru tidak valid")
    }

    const auditRec = await prisma.auditLog.findUnique({
      where: { id: auditId }
    })
    if (!auditRec) {
      throw new Error("Riwayat audit tidak ditemukan")
    }

    const createdAtTime = new Date(auditRec.createdAt).getTime()
    const nowTime = Date.now()
    if (nowTime - createdAtTime > 24 * 60 * 60 * 1000) {
      throw new Error("Batas waktu koreksi 1x24 jam telah terlampaui")
    }

    const trxId = auditRec.pembayaranId
    if (!trxId) {
      throw new Error("Pembayaran tidak ditemukan")
    }

    const pay = await prisma.pembayaran.findUnique({
      where: { id: trxId }
    })
    if (!pay) {
      throw new Error("Pembayaran tidak ditemukan")
    }

    const newStatus = body.newStatus
    const updateFields: any = {
      status: newStatus,
      catatan: body.alasan
    }

    if (newStatus === "Tervalidasi") {
      updateFields.validatedAt = new Date()
      updateFields.validatedBy = body.performedByName
      updateFields.rejectedAt = null
      updateFields.rejectedBy = null
    } else {
      updateFields.rejectedAt = new Date()
      updateFields.rejectedBy = body.performedByName
      updateFields.validatedAt = null
      updateFields.validatedBy = null
    }

    return prisma.$transaction(async (tx) => {
      // 1. Update payment status
      await tx.pembayaran.update({
        where: { id: trxId },
        data: updateFields
      })

      // 2. Update audit log
      const newAction = newStatus === "Tervalidasi" ? "validate_pembayaran" : "reject_pembayaran"
      return tx.auditLog.update({
        where: { id: auditId },
        data: {
          action: newAction,
          catatan: `[KOREKSI] ${body.alasan}`,
          corrected: true,
          correctedBy: body.performedByName,
          correctionReason: body.alasan,
          correctedAt: new Date()
        }
      })
    })
  }
}
