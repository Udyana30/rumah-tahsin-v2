import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  const students = await prisma.siswa.findMany({
    take: 10,
    include: {
      siswaKelas: { include: { kelas: true } },
      siswaKelompok: { include: { kelompok: true } }
    }
  })
  console.log("Found students count:", students.length)
  students.forEach((s, idx) => {
    console.log(`[${idx+1}] NIS: ${s.nis} | Nama: ${s.nama} | Kelas: ${s.siswaKelas[0]?.kelas?.nama || "—"} | Kelompok: ${s.siswaKelompok[0]?.kelompok?.nama || "—"}`)
  })
}

main().finally(() => prisma.$disconnect())
