import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Checking classes and periods in the database...")
  
  // Find or create an active period
  let period = await prisma.periodePendaftaran.findFirst({
    where: { aktif: true }
  })
  
  if (!period) {
    console.log("No active period found. Creating a default active period...")
    period = await prisma.periodePendaftaran.create({
      data: {
        nama: "Angkatan 56 (Juli 2024)",
        aktif: true
      }
    })
  }
  console.log(`Using Period: ${period.nama} (${period.id})`)

  // Find or create the class "Tahsin Lanjutan"
  let kelas = await prisma.kelas.findFirst({
    where: { nama: { contains: "Lanjutan", mode: "insensitive" } }
  })
  
  if (!kelas) {
    console.log("Class 'Tahsin Lanjutan' not found. Creating it...")
    kelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Lanjutan",
        slug: "tahsin-lanjutan",
        deskripsi: "Kelas Lanjutan untuk menyempurnakan bacaan dan tajwid.",
        biaya: 150000,
        kapasitas: 30,
        jadwal: ["Jumat", "Sabtu"],
        aktif: true,
        periodeId: period.id,
        formSchema: []
      }
    })
  }
  console.log(`Using Class: ${kelas.nama} (${kelas.id})`)

  // Find or create group "KL11"
  let kelompok = await prisma.kelompok.findFirst({
    where: { 
      nama: "KL11",
      kelasId: kelas.id
    }
  })

  if (!kelompok) {
    console.log("Group 'KL11' not found. Creating it...")
    kelompok = await prisma.kelompok.create({
      data: {
        nama: "KL11",
        kelasId: kelas.id,
        kapasitas: 30,
        jadwal: []
      }
    })
  }
  console.log(`Using Group: ${kelompok.nama} (${kelompok.id})`)

  // Find or create student "Jatu Budi Pusparini"
  const nis = "RTA-KL24-01"
  const nama = "Jatu Budi Pusparini"
  
  let student = await prisma.siswa.findUnique({
    where: { nis }
  })

  if (student) {
    console.log(`Student ${nis} already exists. Cleaning up relations...`)
    await prisma.siswaKelas.deleteMany({ where: { siswaNis: nis } })
    await prisma.siswaKelompok.deleteMany({ where: { siswaNis: nis } })
    await prisma.siswa.delete({ where: { nis } })
  }

  console.log(`Creating student ${nama} (${nis})...`)
  student = await prisma.siswa.create({
    data: {
      nis,
      nama,
      status: "Aktif",
      whatsapp: "081234567890",
      jenisKelamin: "Perempuan",
      ttl: "Semarang, 12 Maret 1995",
      alamat: "Jl. Lanjutan Indah No. 11, Semarang",
      namaAyah: "Budi Pusparini",
      hpAyah: "081234567891",
      namaIbu: "Siti Rahma",
      hpIbu: "081234567892",
      tanggalDaftar: new Date("2024-03-01"),
      periodeId: period.id,
      formData: {},
      siswaKelas: {
        create: {
          kelasId: kelas.id
        }
      },
      siswaKelompok: {
        create: {
          kelompokId: kelompok.id
        }
      }
    }
  })

  console.log("Successfully seeded student:", student.nama, "NIS:", student.nis)
}

main()
  .catch((e) => {
    console.error("Error seeding:", e)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
