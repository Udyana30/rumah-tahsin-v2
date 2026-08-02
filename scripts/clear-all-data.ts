import { prisma } from "../src/lib/prisma"

async function main() {
  console.log("🧹 Wiping ALL database records (kelas, kelompok, siswa, pembayaran SPP, pendaftar)...")

  await prisma.auditLog.deleteMany({})
  await prisma.detailPembayaran.deleteMany({})
  await prisma.pembayaran.deleteMany({})
  await prisma.pendaftarDinamis.deleteMany({})
  await prisma.siswaKelompok.deleteMany({})
  await prisma.siswaKelas.deleteMany({})
  await prisma.siswa.deleteMany({})
  await prisma.kelompok.deleteMany({})
  await (prisma as any).kelasPrerequisite.deleteMany({})
  await prisma.kelas.deleteMany({})
  await prisma.periodePendaftaran.deleteMany({})
  await prisma.pendaftaranLegacy.deleteMany({})

  console.log("✨ Seluruh data kelas, kelompok, siswa, pendaftar, dan catatan keuangan SPP BERHASIL DIHAPUS (BERSIH TOTAL)!")
}

main()
  .catch((e) => {
    console.error("❌ Error saat menghapus data:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
