/**
 * SCRIPT BACKFILL AMAN: SINKRONISASI PEMBAYARAN & DETAIL SPP DARI DATA PENDAFTARAN
 * -------------------------------------------------------------------------
 * Lokasi: .data-seed/seed/backfill-spp-from-pendaftar.ts
 *
 * Tujuan:
 * Mengisi record `Pembayaran`, `DetailPembayaran`, `AuditLog`, dan `bulanMulaiSpp`
 * (jika masih null) untuk siswa yang SUDAH terlanjur ditempatkan ke kelompok
 * melalui `PendaftarDinamis` (`akunGenerated: true`, `siswaNis != null`),
 * namun belum memiliki catatan pembayaran SPP bulan pertamanya.
 *
 * Jaminan Keamanan Data (Production Safe):
 * 1. Siswa yang berasal dari seed CSV atau input manual (tanpa `PendaftarDinamis`)
 *    TIDAK AKAN PERNAH disentuh atau diubah.
 * 2. Data `PendaftarDinamis` (termasuk `buktiPath`), `SiswaKelas`, `SiswaKelompok`,
 *    `Kelompok`, dan transaksi `Pembayaran` / `DetailPembayaran` yang sudah ada
 *    TIDAK AKAN DIUBAH atau DIHAPUS.
 * 3. Triple anti-duplikasi: melewati siswa jika sudah memiliki pembayaran bulan
 *    awal (`Tervalidasi`/`Menunggu`), sudah punya ID `TRX-REG-*`, atau ID sudah ada.
 *
 * Cara Menjalankan:
 * - Simulasi tanpa menulis DB (--dry-run):
 *     npx tsx .data-seed/seed/backfill-spp-from-pendaftar.ts --dry-run
 * - Eksekusi backfill aman ke DB:
 *     npm run backfill:spp-pendaftar
 *     (atau: npx tsx .data-seed/seed/backfill-spp-from-pendaftar.ts)
 */

import { PrismaClient, StatusPembayaran } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di file .env")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const INDO_MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
]

const MONTH_KEY_MAP: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agustus: 8, august: 8,
  sep: 9, september: 9,
  okt: 10, oktober: 10, october: 10,
  nov: 11, november: 11,
  des: 12, dec: 12, desember: 12, december: 12
}

function parseDetailMonthYear(bulanStr: string, fallbackYear: number): { month: number; year: number } | null {
  if (!bulanStr) return null
  const parts = bulanStr.trim().split(/\s+/)
  const monthKey = parts[0].toLowerCase().substring(0, 3)
  const month = MONTH_KEY_MAP[monthKey]
  if (!month) return null
  const year = parts.length >= 2 && !isNaN(parseInt(parts[1], 10))
    ? parseInt(parts[1], 10)
    : fallbackYear
  return { month, year }
}

function formatNomorPendaftaran(nomor?: string | null, id?: string, createdAt?: Date | null): string {
  if (nomor && nomor.trim()) return nomor
  const dateStr = createdAt ? createdAt.toISOString().slice(0, 10).replace(/-/g, "") : "00000000"
  const suffix = (id || "XXXX").replace(/-/g, "").slice(0, 4).toUpperCase()
  return `PD-${dateStr}-${suffix}`
}

async function backfillSppFromPendaftar() {
  const isDryRun = process.argv.includes("--dry-run")

  console.log("======================================================================")
  console.log(`🛡️  BACKFILL AMAN SPP PENDAFTAR (${isDryRun ? "MODE DRY-RUN / SIMULASI" : "MODE EKSEKUSI"})`)
  console.log("======================================================================\n")

  // Ambil HANYA pendaftar yang sudah ditempatkan menjadi Siswa Aktif (akunGenerated = true)
  const registrants = await prisma.pendaftarDinamis.findMany({
    where: {
      akunGenerated: true,
      siswaNis: { not: null }
    },
    include: {
      kelas: true,
      periode: true,
      siswa: {
        include: {
          pembayaran: {
            include: { detailPembayaran: true }
          },
          siswaKelompok: {
            include: { kelompok: true }
          }
        }
      }
    },
    orderBy: { createdAt: "asc" }
  })

  console.log(`📋 Total pendaftar yang sudah ditempatkan (akunGenerated=true): ${registrants.length}\n`)

  let syncedCount = 0
  let skippedMissingSiswa = 0
  let skippedAlreadyPaid = 0

  for (const reg of registrants) {
    if (!reg.siswa) {
      skippedMissingSiswa++
      continue
    }

    const siswa = reg.siswa
    const refDate = siswa.bulanMulaiSpp || siswa.tanggalDaftar || reg.akunAt || reg.approvedAt || reg.createdAt
    const targetYear = refDate.getUTCFullYear()
    const targetMonthIdx = refDate.getUTCMonth() // 0-indexed
    const targetMonthNum = targetMonthIdx + 1
    const bulanName = INDO_MONTHS_LONG[targetMonthIdx]
    const nomorReg = formatNomorPendaftaran(reg.nomorPendaftaran, reg.id, reg.createdAt)

    // Anti-duplikasi 1: Cek apakah siswa sudah memiliki pembayaran Tervalidasi/Menunggu di bulan & tahun tersebut
    const hasMonthPayment = siswa.pembayaran.some((pay) => {
      if (pay.status !== StatusPembayaran.Tervalidasi && pay.status !== StatusPembayaran.Menunggu) {
        return false
      }
      return pay.detailPembayaran.some((detail) => {
        const parsed = parseDetailMonthYear(detail.bulan, detail.tahun)
        return parsed?.year === targetYear && parsed?.month === targetMonthNum
      })
    })

    // Anti-duplikasi 2: Cek apakah sudah pernah ter-backfill dari pendaftaran ini
    const hasRegPaymentRef = siswa.pembayaran.some(
      (pay) =>
        pay.id.startsWith("TRX-REG-") ||
        (pay.catatan && (pay.catatan.includes(reg.id) || pay.catatan.includes(nomorReg)))
    )

    if (hasMonthPayment || hasRegPaymentRef) {
      skippedAlreadyPaid++
      console.log(`   ⏭️  [LEWATI] ${siswa.nis} - ${siswa.nama} (Sudah memiliki catatan pembayaran untuk ${bulanName} ${targetYear})`)
      continue
    }

    const txRefDate = reg.akunAt || reg.approvedAt || siswa.tanggalDaftar || new Date()
    const dateCode = txRefDate.toISOString().slice(0, 10).replace(/-/g, "")
    const regSuffix = reg.id.replace(/-/g, "").slice(0, 8).toUpperCase()
    const paymentId = `TRX-REG-${dateCode}-${regSuffix}`

    // Anti-duplikasi 3: Cek eksistensi ID pembayaran
    const existingById = await prisma.pembayaran.findUnique({ where: { id: paymentId } })
    if (existingById) {
      skippedAlreadyPaid++
      console.log(`   ⏭️  [LEWATI] ${siswa.nis} - ${siswa.nama} (ID Transaksi ${paymentId} sudah ada)`)
      continue
    }

    const nominalSpp = reg.biaya > 0 ? reg.biaya : (reg.kelas?.biaya ?? 150000)
    const kelompokName = siswa.siswaKelompok?.[0]?.kelompok?.nama || "-"
    const kelasName = reg.kelas?.nama || "-"
    const paymentDate = reg.submittedAt || reg.approvedAt || reg.akunAt || siswa.tanggalDaftar
    const validatorName = reg.approvedBy || "Admin"
    const startSppDate = new Date(Date.UTC(targetYear, targetMonthIdx, 1))

    if (isDryRun) {
      console.log(
        `   🔍 [SIMULASI] Akan membuat ${paymentId} | NIS: ${siswa.nis} (${siswa.nama}) | ` +
        `Bulan: ${bulanName} ${targetYear} | Nominal: Rp ${nominalSpp.toLocaleString("id-ID")} | ` +
        `Bukti: ${reg.buktiPath ? "Ada" : "Tidak ada (null)"}`
      )
      syncedCount++
      continue
    }

    await prisma.$transaction(async (tx) => {
      // Lengkapi bulanMulaiSpp hanya jika masih null (tidak pernah menimpa nilai yang sudah ada)
      if (!siswa.bulanMulaiSpp) {
        await tx.siswa.updateMany({
          where: { nis: siswa.nis, bulanMulaiSpp: null },
          data: { bulanMulaiSpp: startSppDate }
        })
      }

      await tx.pembayaran.create({
        data: {
          id: paymentId,
          nis: siswa.nis,
          total: nominalSpp,
          keterangan: `Pembayaran Pendaftaran & SPP ${bulanName} ${targetYear}`,
          tanggal: paymentDate,
          buktiPath: reg.buktiPath || null,
          pengirim: siswa.nama,
          catatan: `Backfill aman dari pendaftaran ${nomorReg} (${kelasName} - ${kelompokName})`,
          status: StatusPembayaran.Tervalidasi,
          validatedBy: validatorName,
          validatedAt: reg.approvedAt || reg.akunAt || siswa.tanggalDaftar,
          detailPembayaran: {
            create: {
              item: `SPP ${bulanName}`,
              bulan: bulanName,
              tahun: targetYear,
              nominal: nominalSpp,
              kelasId: reg.kelasId
            }
          }
        }
      })

      await tx.auditLog.create({
        data: {
          action: "validate_pembayaran",
          pembayaranId: paymentId,
          nis: siswa.nis,
          performedByName: validatorName,
          performedByEmail: validatorName.includes("@") ? validatorName : "admin@tahsin.com",
          catatan: `Backfill validasi otomatis dari pendaftaran ${nomorReg}`
        }
      })
    })

    syncedCount++
    console.log(
      `   ✅ [DISINKRON] ${paymentId} | NIS: ${siswa.nis} (${siswa.nama}) | ` +
      `SPP ${bulanName} ${targetYear} (Rp ${nominalSpp.toLocaleString("id-ID")})`
    )
  }

  console.log("\n======================================================================")
  console.log(`📊 RINGKASAN ${isDryRun ? "SIMULASI (DRY-RUN)" : "BACKFILL SPP PENDAFTAR"}:`)
  console.log(`   ├─ ${isDryRun ? "Akan Disinkronkan" : "Berhasil Disinkronkan"} : ${syncedCount} Siswa`)
  console.log(`   ├─ Dilewati (Sudah Ada SPP) : ${skippedAlreadyPaid} Siswa`)
  console.log(`   └─ Dilewati (Siswa Dihapus) : ${skippedMissingSiswa} Record`)
  console.log("======================================================================")
}

backfillSppFromPendaftar()
  .catch((err) => {
    console.error("❌ Gagal menjalankan backfill SPP pendaftar:", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
