import { prisma } from "../src/lib/prisma"

async function main() {
  console.log("Starting RiwayatStudiSiswa sync for existing students...")

  const students = await prisma.siswa.findMany({
    include: {
      riwayatStudi: true
    }
  })

  let count = 0
  for (const s of students) {
    if (!s.riwayatStudi || s.riwayatStudi.length === 0) {
      const regDate = s.tanggalDaftar ? new Date(s.tanggalDaftar) : new Date(2026, 0, 1)
      const initialStatus = (s.status as any) || "Aktif"

      await prisma.riwayatStudiSiswa.create({
        data: {
          siswaNis: s.nis,
          status: initialStatus,
          tanggalMulai: isNaN(regDate.getTime()) ? new Date(2026, 0, 1) : regDate
        }
      })
      count++
    }
  }

  console.log(`Successfully created ${count} initial status history records for active students.`)
}

main()
  .catch((e) => {
    console.error("Migration sync error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
