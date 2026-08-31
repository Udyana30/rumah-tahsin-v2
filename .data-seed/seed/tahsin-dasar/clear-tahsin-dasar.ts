import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan di .env")
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function clearTahsinDasar() {
  console.log("==========================================================")
  console.log("🧹 MEMULAI PEMBERSIHAN DATA OPERASIONAL TAHSIN DASAR...")
  console.log("==========================================================")

  const targetKelas = await prisma.kelas.findFirst({
    where: { OR: [{ slug: "tahsin-dasar" }, { nama: "Tahsin Dasar" }] }
  })

  if (!targetKelas) {
    console.log("❌ Kelas Tahsin Dasar tidak ditemukan di database.")
    return
  }

  // 1. Cari NIS siswa yang terdaftar di kelas Tahsin Dasar
  const siswaKelasList = await prisma.siswaKelas.findMany({
    where: { kelasId: targetKelas.id },
    select: { siswaNis: true }
  })
  const nisList = siswaKelasList.map(s => s.siswaNis)

  console.log(`📋 Ditemukan ${nisList.length} siswa di Kelas Tahsin Dasar. Memulai penghapusan data...`)

  if (nisList.length > 0) {
    // Hapus detail pembayaran
    const deletedDetails = await prisma.detailPembayaran.deleteMany({
      where: { pembayaran: { nis: { in: nisList } } }
    })
    console.log(`  ├─ DetailPembayaran terhapus: ${deletedDetails.count}`)

    // Hapus pembayaran
    const deletedPayments = await prisma.pembayaran.deleteMany({
      where: { nis: { in: nisList } }
    })
    console.log(`  ├─ Pembayaran terhapus: ${deletedPayments.count}`)

    // Hapus relasi siswa-kelompok
    const deletedSiswaKelompok = await prisma.siswaKelompok.deleteMany({
      where: { siswaNis: { in: nisList } }
    })
    console.log(`  ├─ SiswaKelompok terhapus: ${deletedSiswaKelompok.count}`)

    // Hapus relasi siswa-kelas
    const deletedSiswaKelas = await prisma.siswaKelas.deleteMany({
      where: { kelasId: targetKelas.id }
    })
    console.log(`  ├─ SiswaKelas terhapus: ${deletedSiswaKelas.count}`)

    // Hapus data siswa
    const deletedSiswa = await prisma.siswa.deleteMany({
      where: { nis: { in: nisList } }
    })
    console.log(`  └─ Siswa terhapus: ${deletedSiswa.count}`)
  }

  // 2. Hapus Kelompok-kelompok milik Tahsin Dasar (agar dapat dibuat ulang dengan nama kode murni tanpa prefix "Kelompok ")
  const deletedKelompok = await prisma.kelompok.deleteMany({
    where: { kelasId: targetKelas.id }
  })
  console.log(`✨ Kelompok Tahsin Dasar terhapus: ${deletedKelompok.count}`)

  console.log("==========================================================")
  console.log("✅ Pembersihan data operasional Tahsin Dasar SELESAI!")
  console.log("   (Master Kelas Tahsin Dasar ID: " + targetKelas.id + " TETAP UTUH)")
  console.log("==========================================================")
}

clearTahsinDasar()
  .catch((e) => {
    console.error("❌ Gagal membersihkan data Tahsin Dasar:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
