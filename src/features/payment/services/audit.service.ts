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

function parseDateQuery(q: string): { gte: Date; lte: Date } | null {
  const clean = q.toLowerCase().trim()
  
  // Try YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10)
    const m = parseInt(isoMatch[2], 10) - 1
    const d = parseInt(isoMatch[3], 10)
    return {
      gte: new Date(Date.UTC(y, m, d, 0, 0, 0)),
      lte: new Date(Date.UTC(y, m, d, 23, 59, 59, 999))
    }
  }

  // Try DD-MM-YYYY or DD/MM/YYYY
  const indoMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (indoMatch) {
    const d = parseInt(indoMatch[1], 10)
    const m = parseInt(indoMatch[2], 10) - 1
    const y = parseInt(indoMatch[3], 10)
    return {
      gte: new Date(Date.UTC(y, m, d, 0, 0, 0)),
      lte: new Date(Date.UTC(y, m, d, 23, 59, 59, 999))
    }
  }

  // Try "1 September" or "1 September 2026"
  const monthMap: Record<string, number> = {
    januari: 0, jan: 0, feb: 1, februari: 1, mar: 2, maret: 2, apr: 3, april: 3,
    mei: 4, jun: 5, juni: 5, jul: 6, juli: 6, ags: 7, agustus: 7, sep: 8, september: 8,
    okt: 9, oktober: 9, nov: 10, november: 10, des: 11, desember: 11
  }

  const textDateMatch = clean.match(/^(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?$/)
  if (textDateMatch) {
    const d = parseInt(textDateMatch[1], 10)
    const mStr = textDateMatch[2]
    const y = textDateMatch[3] ? parseInt(textDateMatch[3], 10) : new Date().getFullYear()
    if (monthMap[mStr] !== undefined) {
      const m = monthMap[mStr]
      return {
        gte: new Date(Date.UTC(y, m, d, 0, 0, 0)),
        lte: new Date(Date.UTC(y, m, d, 23, 59, 59, 999))
      }
    }
  }

  return null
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

    // Search query q (name, nis, id, trx_id, validator, catatan, date)
    if (options.q && options.q.trim()) {
      const q = options.q.trim()
      const dateRange = parseDateQuery(q)

      const searchOr: any[] = [
        { id: { contains: q, mode: "insensitive" } },
        { pembayaranId: { contains: q, mode: "insensitive" } },
        { nis: { contains: q, mode: "insensitive" } },
        { performedByName: { contains: q, mode: "insensitive" } },
        { performedByEmail: { contains: q, mode: "insensitive" } },
        { catatan: { contains: q, mode: "insensitive" } },
        {
          pembayaran: {
            is: {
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
        }
      ]

      if (dateRange) {
        searchOr.push({ createdAt: { gte: dateRange.gte, lte: dateRange.lte } })
      }

      where.AND.push({ OR: searchOr })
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
