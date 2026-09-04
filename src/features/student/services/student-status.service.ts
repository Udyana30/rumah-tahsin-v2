import { prisma } from "@/lib/prisma"
import { StatusStudiSiswa } from "@prisma/client"

export interface CreateStatusTransitionInput {
  siswaNis: string
  status: StatusStudiSiswa
  tanggalMulai: Date | string
  tanggalSelesai?: Date | string | null
  alasan?: string | null
  approvedBy?: string | null
}

export interface CutiPeriodInput {
  tanggalMulai: Date | string
  tanggalSelesai?: Date | string | null
  alasan?: string | null
}

export class StudentStatusService {
  /**
   * Synchronize real-time status of student based on today's date (SSOT)
   * A student is only 'Cuti' in real-time if today falls within their Cuti date range.
   */
  static async syncRealtimeStudentStatus(siswaNis: string) {
    const today = new Date()

    // 1. Check if there is an active status record covering TODAY
    const activeRecordToday = await prisma.riwayatStudiSiswa.findFirst({
      where: {
        siswaNis,
        tanggalMulai: { lte: today },
        OR: [
          { tanggalSelesai: null },
          { tanggalSelesai: { gte: today } }
        ]
      },
      orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
    })

    let effectiveStatus: StatusStudiSiswa = "Aktif"

    if (activeRecordToday) {
      effectiveStatus = activeRecordToday.status
    } else {
      // 2. If no record covers today (e.g. past cuti ended and no newer record created yet), check latest overall
      const latestOverall = await prisma.riwayatStudiSiswa.findFirst({
        where: { siswaNis },
        orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
      })

      if (latestOverall) {
        if (latestOverall.status === "Lulus" || latestOverall.status === "Keluar") {
          effectiveStatus = latestOverall.status
        } else if (latestOverall.status === "Cuti" && latestOverall.tanggalSelesai && latestOverall.tanggalSelesai < today) {
          effectiveStatus = "Aktif"
        } else {
          effectiveStatus = latestOverall.status
        }
      }
    }

    await prisma.siswa.update({
      where: { nis: siswaNis },
      data: { status: effectiveStatus as any }
    })

    return effectiveStatus
  }

  /**
   * Evaluasi dan sinkronisasi otomatis status siswa jika masa cuti telah berakhir
   */
  static async evaluateAndSyncStudentStatus(siswaNis: string) {
    const today = new Date()

    // Cari riwayat cuti paling akhir yang sudah memiliki tanggalSelesai dan hari ini > tanggalSelesai
    const expiredCuti = await prisma.riwayatStudiSiswa.findFirst({
      where: {
        siswaNis,
        status: "Cuti",
        tanggalSelesai: {
          not: null,
          lt: today
        }
      },
      orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
    })

    if (expiredCuti && expiredCuti.tanggalSelesai) {
      const newerRecord = await prisma.riwayatStudiSiswa.findFirst({
        where: {
          siswaNis,
          tanggalMulai: {
            gt: expiredCuti.tanggalSelesai
          }
        }
      })

      if (!newerRecord) {
        const returnDate = new Date(expiredCuti.tanggalSelesai)
        returnDate.setDate(returnDate.getDate() + 1)

        await prisma.riwayatStudiSiswa.create({
          data: {
            siswaNis,
            status: "Aktif",
            tanggalMulai: returnDate,
            alasan: "Otomatis aktif kembali setelah masa cuti berakhir",
            approvedBy: "Sistem (Otomatis)"
          }
        })
      }
    }

    return this.syncRealtimeStudentStatus(siswaNis)
  }

  /**
   * Mengambil seluruh riwayat status studi siswa secara kronologis (setelah disinkronkan)
   */
  static async getStudentStatusHistory(siswaNis: string) {
    await this.evaluateAndSyncStudentStatus(siswaNis)
    return prisma.riwayatStudiSiswa.findMany({
      where: { siswaNis },
      orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
    })
  }

  /**
   * Mengajukan/Membuat transisi status studi baru untuk siswa (Aktif, Cuti, Lulus, Keluar)
   */
  static async createStatusTransition(input: CreateStatusTransitionInput) {
    const { siswaNis, status, tanggalMulai, tanggalSelesai, alasan, approvedBy } = input
    const startDate = new Date(tanggalMulai)
    const endDate = tanggalSelesai ? new Date(tanggalSelesai) : null

    // 1. Close any open-ended (tanggalSelesai = null) records before the new start date
    const openRecords = await prisma.riwayatStudiSiswa.findMany({
      where: {
        siswaNis,
        tanggalSelesai: null
      },
      orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
    })

    for (const rec of openRecords) {
      const prevEnd = new Date(startDate)
      prevEnd.setDate(prevEnd.getDate() - 1)

      await prisma.riwayatStudiSiswa.update({
        where: { id: rec.id },
        data: {
          tanggalSelesai: prevEnd < rec.tanggalMulai ? rec.tanggalMulai : prevEnd
        }
      })
    }

    // 2. Delete or truncate records whose tanggalMulai >= startDate (future records superseded by the new transition)
    const futureOrOverlapping = await prisma.riwayatStudiSiswa.findMany({
      where: {
        siswaNis,
        tanggalMulai: { gte: startDate }
      }
    })

    for (const rec of futureOrOverlapping) {
      if (endDate === null || new Date(rec.tanggalMulai) <= endDate) {
        await prisma.riwayatStudiSiswa.delete({ where: { id: rec.id } })
      }
    }

    // 3. Truncate any record whose range overlaps the new period from behind
    const overlappingBehind = await prisma.riwayatStudiSiswa.findMany({
      where: {
        siswaNis,
        tanggalMulai: { lt: startDate },
        tanggalSelesai: { gte: startDate }
      }
    })

    for (const rec of overlappingBehind) {
      const truncatedEnd = new Date(startDate)
      truncatedEnd.setDate(truncatedEnd.getDate() - 1)
      await prisma.riwayatStudiSiswa.update({
        where: { id: rec.id },
        data: {
          tanggalSelesai: truncatedEnd < rec.tanggalMulai ? rec.tanggalMulai : truncatedEnd
        }
      })
    }

    // 4. Create the new status record
    const newRecord = await prisma.riwayatStudiSiswa.create({
      data: {
        siswaNis,
        status,
        tanggalMulai: startDate,
        tanggalSelesai: endDate,
        alasan: alasan || null,
        approvedBy: approvedBy || "Admin Sistem"
      }
    })

    // 5. Synchronize real-time status on Siswa according to today's date
    await this.syncRealtimeStudentStatus(siswaNis)

    return newRecord
  }

  /**
   * Mengajukan beberapa periode cuti non-sekuensial sekaligus
   */
  static async createBatchCutiTransitions(
    siswaNis: string,
    periods: CutiPeriodInput[],
    approvedBy?: string | null
  ) {
    if (!periods || periods.length === 0) return []

    const sorted = [...periods].sort(
      (a, b) => new Date(a.tanggalMulai).getTime() - new Date(b.tanggalMulai).getTime()
    )

    const results = []
    for (const p of sorted) {
      const res = await this.createStatusTransition({
        siswaNis,
        status: "Cuti",
        tanggalMulai: p.tanggalMulai,
        tanggalSelesai: p.tanggalSelesai,
        alasan: p.alasan || "Pengajuan Cuti",
        approvedBy
      })
      results.push(res)
    }

    return results
  }

  /**
   * Re-aktivasi Dini (Kembali Aktif Manual) dari Cuti/Keluar
   */
  static async reactivateStudentEarly(siswaNis: string, approvedBy?: string | null) {
    const today = new Date()
    return this.createStatusTransition({
      siswaNis,
      status: "Aktif",
      tanggalMulai: today,
      alasan: "Re-aktivasi dini (Kembali Aktif)",
      approvedBy
    })
  }

  /**
   * Hapus / Batalkan catatan riwayat status studi siswa (misal salah pengajuan cuti)
   * Mengkalkulasi ulang status keaktifan siswa terkini secara otomatis (SSOT).
   */
  static async deleteStatusTransition(id: string, siswaNis: string) {
    const latestRecord = await prisma.riwayatStudiSiswa.findFirst({
      where: { siswaNis },
      orderBy: [{ tanggalMulai: "desc" }, { createdAt: "desc" }]
    })

    if (latestRecord && latestRecord.id === id) {
      throw new Error("Versi berjalan saat ini tidak dapat dihapus. Silahkan gunakan alur Pengajuan Status untuk mengubah keaktifan terkini.")
    }

    await prisma.riwayatStudiSiswa.deleteMany({
      where: {
        id,
        siswaNis
      }
    })

    const updatedStatus = await this.syncRealtimeStudentStatus(siswaNis)

    return { ok: true, currentStatus: updatedStatus }
  }
}
