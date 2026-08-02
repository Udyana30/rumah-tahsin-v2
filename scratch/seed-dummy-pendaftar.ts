import 'dotenv/config'
import { PrismaClient, StatusPendaftar } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Seeding dummy registrants for all status types...")

  // 1. Get or create active period
  let period = await prisma.periodePendaftaran.findFirst({
    where: { aktif: true }
  })
  if (!period) {
    period = await prisma.periodePendaftaran.create({
      data: {
        nama: "Angkatan 56 (Juli 2024)",
        aktif: true
      }
    })
  }
  console.log(`Using Period: ${period.nama} (${period.id})`)

  // 2. Get or create class
  let kelas = await prisma.kelas.findFirst({
    where: { aktif: true }
  })
  if (!kelas) {
    kelas = await prisma.kelas.create({
      data: {
        nama: "Tahsin Regular",
        slug: "tahsin-regular",
        deskripsi: "Kelas Tahsin Dasar dan Perbaikan Bacaan",
        biaya: 150000,
        kapasitas: 30,
        jadwal: ["Senin", "Rabu"],
        aktif: true,
        periodeId: period.id,
        formSchema: [
          { id: "f_nama", label: "NAMA LENGKAP", type: "text", required: true },
          { id: "f_whatsapp", label: "NOMOR WHATSAPP", type: "text", required: true },
          { id: "f_alamat", label: "ALAMAT DOMISILI", type: "textarea", required: false }
        ]
      }
    })
  }
  console.log(`Using Class: ${kelas.nama} (${kelas.id})`)

  // Sample dummy pendaftar list covering all 6 statuses
  const dummyItems = [
    {
      id: "REG-DRAFT-01",
      status: StatusPendaftar.Menunggu_Pembayaran,
      nama: "Ahmad Pembayaran",
      whatsapp: "081234567891",
      alamat: "Jl. Mawar No. 10, Jakarta",
      buktiPath: null,
      submittedAt: null,
      approvedAt: null,
      rejectedAt: null,
      revisiAt: null,
      alasanTolak: null,
      revisiCatatan: null,
      akunGenerated: false,
    },
    {
      id: "REG-VERIF-02",
      status: StatusPendaftar.Menunggu_Verifikasi,
      nama: "Budi Verifikasi",
      whatsapp: "081234567892",
      alamat: "Jl. Anggrek No. 20, Bandung",
      buktiPath: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
      submittedAt: new Date(),
      approvedAt: null,
      rejectedAt: null,
      revisiAt: null,
      alasanTolak: null,
      revisiCatatan: null,
      akunGenerated: false,
    },
    {
      id: "REG-REVISI-03",
      status: StatusPendaftar.Revisi_Diperlukan,
      nama: "Citra Revisi",
      whatsapp: "081234567893",
      alamat: "Jl. Melati No. 30, Surabaya",
      buktiPath: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
      submittedAt: new Date(),
      approvedAt: null,
      rejectedAt: null,
      revisiAt: new Date(),
      alasanTolak: null,
      revisiCatatan: "Mohon unggah struk transfer yang lebih jelas, nominal dan tanggal transfer pada gambar sebelumnya buram.",
      akunGenerated: false,
    },
    {
      id: "REG-APPROVE-04",
      status: StatusPendaftar.Disetujui,
      nama: "Dewi Disetujui",
      whatsapp: "081234567894",
      alamat: "Jl. Dahlia No. 40, Yogyakarta",
      buktiPath: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
      submittedAt: new Date(),
      approvedAt: new Date(),
      approvedBy: "Admin Tahsin",
      rejectedAt: null,
      revisiAt: null,
      alasanTolak: null,
      revisiCatatan: null,
      akunGenerated: false,
    },
    {
      id: "REG-TOLAK-05",
      status: StatusPendaftar.Ditolak,
      nama: "Eko Ditolak",
      whatsapp: "081234567895",
      alamat: "Jl. Kamboja No. 50, Semarang",
      buktiPath: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
      submittedAt: new Date(),
      approvedAt: null,
      rejectedAt: new Date(),
      rejectedBy: "Admin Tahsin",
      alasanTolak: "Nominal pembayaran tidak sesuai dengan biaya pendaftaran dan bukti transfer tidak valid.",
      revisiAt: null,
      revisiCatatan: null,
      akunGenerated: false,
    },
    {
      id: "REG-AKTIF-06",
      status: StatusPendaftar.Siswa_Aktif,
      nama: "Fajar Siswa Aktif",
      whatsapp: "081234567896",
      alamat: "Jl. Kenanga No. 60, Solo",
      buktiPath: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80",
      submittedAt: new Date(),
      approvedAt: new Date(),
      approvedBy: "Admin Tahsin",
      rejectedAt: null,
      revisiAt: null,
      alasanTolak: null,
      revisiCatatan: null,
      akunGenerated: true,
      akunAt: new Date(),
    }
  ]

  for (const item of dummyItems) {
    // Determine form data schema keys if schema exists
    let formDataObj: Record<string, any> = {
      nama: item.nama,
      whatsapp: item.whatsapp,
      alamat: item.alamat,
    }

    // Upsert into database
    await prisma.pendaftarDinamis.upsert({
      where: { id: item.id },
      update: {
        kelasId: kelas.id,
        biaya: kelas.biaya,
        formData: formDataObj,
        buktiPath: item.buktiPath,
        status: item.status,
        periodeId: period.id,
        submittedAt: item.submittedAt,
        approvedAt: item.approvedAt,
        approvedBy: item.approvedBy,
        rejectedAt: item.rejectedAt,
        rejectedBy: item.rejectedBy,
        alasanTolak: item.alasanTolak,
        revisiAt: item.revisiAt,
        revisiCatatan: item.revisiCatatan,
        akunGenerated: item.akunGenerated,
        akunAt: item.akunAt,
      },
      create: {
        id: item.id,
        kelasId: kelas.id,
        biaya: kelas.biaya,
        formData: formDataObj,
        buktiPath: item.buktiPath,
        status: item.status,
        periodeId: period.id,
        submittedAt: item.submittedAt,
        approvedAt: item.approvedAt,
        approvedBy: item.approvedBy,
        rejectedAt: item.rejectedAt,
        rejectedBy: item.rejectedBy,
        alasanTolak: item.alasanTolak,
        revisiAt: item.revisiAt,
        revisiCatatan: item.revisiCatatan,
        akunGenerated: item.akunGenerated,
        akunAt: item.akunAt,
      }
    })
    console.log(`[OK] Upserted dummy registrant: ${item.id} (${item.status}) - ${item.nama}`)
  }

  console.log("All dummy registrants seeded successfully!")
}

main()
  .catch((e) => {
    console.error("Error seeding dummy registrants:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
