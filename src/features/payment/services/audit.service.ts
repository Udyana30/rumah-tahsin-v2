import { prisma } from "@/lib/prisma"

export interface AuditLogQueryOptions {
  page?: number
  limit?: number
  q?: string
  action?: string
  kelasId?: string
  kelompokId?: string
  validator?: string
  sortOrder?: "asc" | "desc"
}

export class AuditService {
  static async listAuditLogs(options: AuditLogQueryOptions = {}) {
    const page = Math.max(1, options.page || 1)
    const limit = Math.max(1, Math.min(200, options.limit || 30))
    const skip = (page - 1) * limit
    const sortOrder = options.sortOrder === "asc" ? "asc" : "desc"

    const where: any = {
      AND: [
        {
          OR: [
            { action: { in: ["validate_pembayaran", "reject_pembayaran"] } },
            { pembayaranId: null }
          ]
        }
      ]
    }

    // Action filter
    if (options.action && options.action !== "all") {
      if (options.action === "koreksi") {
        where.AND.push({ corrected: true })
      } else {
        where.AND.push({ action: options.action })
      }
    }

    // Validator filter
    if (options.validator && options.validator !== "all") {
      where.AND.push({ performedByName: options.validator })
    }

    // Class filter
    if (options.kelasId && options.kelasId !== "all" && options.kelasId !== "semua") {
      where.AND.push({
        pembayaran: {
          siswa: {
            siswaKelas: {
              some: { kelasId: options.kelasId }
            }
          }
        }
      })
    }

    // Group filter
    if (options.kelompokId && options.kelompokId !== "all" && options.kelompokId !== "semua") {
      where.AND.push({
        pembayaran: {
          siswa: {
            siswaKelompok: {
              some: { kelompokId: options.kelompokId }
            }
          }
        }
      })
    }

    // Search query q (name, nis, id, trx_id, validator, catatan)
    if (options.q && options.q.trim()) {
      const q = options.q.trim()
      where.AND.push({
        OR: [
          { id: { contains: q, mode: "insensitive" } },
          { pembayaranId: { contains: q, mode: "insensitive" } },
          { nis: { contains: q, mode: "insensitive" } },
          { performedByName: { contains: q, mode: "insensitive" } },
          { performedByEmail: { contains: q, mode: "insensitive" } },
          { catatan: { contains: q, mode: "insensitive" } },
          {
            pembayaran: {
              OR: [
                { pengirim: { contains: q, mode: "insensitive" } },
                { nis: { contains: q, mode: "insensitive" } },
                {
                  siswa: {
                    OR: [
                      { nama: { contains: q, mode: "insensitive" } },
                      { nis: { contains: q, mode: "insensitive" } }
                    ]
                  }
                }
              ]
            }
          }
        ]
      })
    }

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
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
        orderBy: { createdAt: sortOrder },
        skip,
        take: limit
      })
    ])

    return {
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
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
