import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import dotenv from "dotenv"

dotenv.config()

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function cleanupK2026Anomaly() {
  console.log("==========================================================")
  console.log("🧹 PEMBERSIHAN KELOMPOK ANOMALI: K-2026")
  console.log("==========================================================")

  const k2026 = await prisma.kelompok.findFirst({
    where: { nama: "K-2026" }
  })

  if (!k2026) {
    console.log("✅ Kelompok 'K-2026' sudah tidak ada di database.")
    return
  }

  // 1. Hapus relasi SiswaKelompok yang terhubung ke K-2026
  const deletedRelasi = await prisma.siswaKelompok.deleteMany({
    where: { kelompokId: k2026.id }
  })
  console.log(`1️⃣  Dihapus ${deletedRelasi.count} relasi siswa ke kelompok 'K-2026'.`)

  // 2. Hapus kelompok K-2026 itu sendiri
  await prisma.kelompok.delete({
    where: { id: k2026.id }
  })
  console.log(`2️⃣  Kelompok dummy 'K-2026' berhasil dihapus dari database.`)

  // 3. Verifikasi santri KL0426547
  const student = await prisma.siswa.findUnique({
    where: { nis: "KL0426547" },
    include: {
      siswaKelompok: {
        include: { kelompok: true }
      }
    }
  })

  console.log("\n✅ Verifikasi status santri KL0426547 sekarang:")
  console.log(`   Nama: ${student?.nama}`)
  console.log(`   Kelompok Aktif: ${student?.siswaKelompok.map(sk => sk.kelompok.nama).join(", ") || "-"}`)
  console.log("==========================================================")

  await prisma.$disconnect()
  await pool.end()
}

if (require.main === module) {
  cleanupK2026Anomaly()
    .catch(console.error)
    .finally(() => process.exit(0))
}
