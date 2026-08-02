import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di file .env. Pastikan file .env ada di root project.")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

/**
 * Script Pembersihan Database (Reset Data Pembelajaran & Transaksi):
 * -----------------------------------------------------------------
 * Menghapus seluruh data operational:
 * - DetailPembayaran & Pembayaran (Riwayat SPP)
 * - AuditLog (Jurnal Audit)
 * - Siswa, SiswaKelas, SiswaKelompok, RiwayatSiswaKelas (Data Santri & Penempatan)
 * - PendaftarDinamis & PendaftaranLegacy (Data Calon Pendaftar)
 * - Kelompok & Kelas (Struktur Kelas)
 *
 * PERHATIAN:
 * - Table `PeriodePendaftaran` TIDAK AKAN DIHAPUS (Tetap Dipertahankan Sesuai Aturan).
 * - Akun `User` (Admin & Bendahara) & Konfigurasi Sistem TIDAK DIHAPUS.
 */
async function clearDatabaseData() {
  console.log("==========================================================")
  console.log("🧹 MEMULAI PEMBERSIHAN DATA OPERASIONAL DATABASE...")
  console.log("==========================================================")

  try {
    // Jalankan pembersihan dalam urutan ketergantungan (Child -> Parent)
    await prisma.$transaction(async (tx) => {
      console.log("1️⃣  Menghapus Rincian Pembayaran (DetailPembayaran)...")
      const detailCount = await tx.detailPembayaran.deleteMany({})
      console.log(`    └─ ${detailCount.count} detail pembayaran berhasil dihapus.`)

      console.log("2️⃣  Menghapus Jurnal Audit (AuditLog)...")
      const auditCount = await tx.auditLog.deleteMany({})
      console.log(`    └─ ${auditCount.count} log audit berhasil dihapus.`)

      console.log("3️⃣  Menghapus Transaksi Pembayaran SPP (Pembayaran)...")
      const bayarCount = await tx.pembayaran.deleteMany({})
      console.log(`    └─ ${bayarCount.count} data pembayaran berhasil dihapus.`)

      console.log("4️⃣  Menghapus Penempatan Kelompok Santri (SiswaKelompok)...")
      const skelCount = await tx.siswaKelompok.deleteMany({})
      console.log(`    └─ ${skelCount.count} data siswa-kelompok berhasil dihapus.`)

      console.log("5️⃣  Menghapus Penempatan Kelas Santri (SiswaKelas)...")
      const sklasCount = await tx.siswaKelas.deleteMany({})
      console.log(`    └─ ${sklasCount.count} data siswa-kelas berhasil dihapus.`)

      console.log("6️⃣  Menghapus Riwayat Mutasi Kelas (RiwayatSiswaKelas)...")
      const riwayatCount = await tx.riwayatSiswaKelas.deleteMany({})
      console.log(`    └─ ${riwayatCount.count} riwayat kelas berhasil dihapus.`)

      console.log("7️⃣  Menghapus Pendaftar Baru (PendaftarDinamis)...")
      const pendaftarCount = await tx.pendaftarDinamis.deleteMany({})
      console.log(`    └─ ${pendaftarCount.count} pendaftar dinamis berhasil dihapus.`)

      console.log("8️⃣  Menghapus Pendaftar Arsip (PendaftaranLegacy)...")
      const legacyCount = await tx.pendaftaranLegacy.deleteMany({})
      console.log(`    └─ ${legacyCount.count} pendaftaran legacy berhasil dihapus.`)

      console.log("9️⃣  Menghapus Data Induk Santri (Siswa)...")
      const siswaCount = await tx.siswa.deleteMany({})
      console.log(`    └─ ${siswaCount.count} data siswa berhasil dihapus.`)

      console.log("🔟 Menghapus Kelompok Belajar (Kelompok)...")
      const kelompokCount = await tx.kelompok.deleteMany({})
      console.log(`    └─ ${kelompokCount.count} kelompok berhasil dihapus.`)

      console.log("1️⃣1️⃣ Menghapus Program Kelas (Kelas)...")
      const kelasCount = await tx.kelas.deleteMany({})
      console.log(`    └─ ${kelasCount.count} kelas berhasil dihapus.`)
    })

    console.log("\n==========================================================")
    console.log("✅ PEMBERSIHAN DATA SELESAI DENGAN SUKSES!")
    console.log("📌 Catatan: Table PeriodePendaftaran & Akun Admin/Bendahara TETAP UTUH.")
    console.log("==========================================================")
  } catch (error) {
    console.error("❌ Terjadi kesalahan saat pembersihan database:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

clearDatabaseData()