import 'dotenv/config'
import { PrismaClient, StatusPembayaran, StatusSiswa, Gender } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Cleaning up existing student and payment data...")

  // Delete dependent tables first
  await prisma.detailPembayaran.deleteMany({})
  await prisma.auditLog.deleteMany({})
  await prisma.pembayaran.deleteMany({})
  await prisma.pendaftarDinamis.deleteMany({})
  await prisma.siswaKelas.deleteMany({})
  await prisma.siswaKelompok.deleteMany({})
  await prisma.siswa.deleteMany({})

  console.log("Cleanup finished. Seeding active period for 2026/2027...")

  // Deactivate all old periods
  await prisma.periodePendaftaran.updateMany({
    data: { aktif: false }
  })

  // Create active period for 2026
  const period = await prisma.periodePendaftaran.create({
    data: {
      nama: "Angkatan 58 (Juli 2026)",
      aktif: true
    }
  })
  console.log(`Active Period created: ${period.nama} (${period.id})`)

  // Create Classes
  const classLanjutan = await prisma.kelas.create({
    data: {
      nama: "Tahsin Lanjutan",
      slug: "tahsin-lanjutan-2026",
      deskripsi: "Kelas Lanjutan untuk menyempurnakan bacaan dan tajwid.",
      biaya: 150000,
      kapasitas: 30,
      periodeId: period.id,
      aktif: true
    }
  })

  const classDasar = await prisma.kelas.create({
    data: {
      nama: "Tahsin Dasar",
      slug: "tahsin-dasar-2026",
      deskripsi: "Kelas Dasar untuk mengenal huruf hijaiyah dan makhraj.",
      biaya: 150000,
      kapasitas: 30,
      periodeId: period.id,
      aktif: true
    }
  })
  console.log("Classes created.")

  // Create Groups
  const groupLanjutan = await prisma.kelompok.create({
    data: {
      kelasId: classLanjutan.id,
      nama: "Kelompok Lanjutan A",
      deskripsi: "Jadwal Sabtu sore",
      jadwal: JSON.stringify([{ hari: "Sabtu", jam_mulai: "16:00", jam_selesai: "17:30" }]),
      kapasitas: 15
    }
  })

  const groupDasar = await prisma.kelompok.create({
    data: {
      kelasId: classDasar.id,
      nama: "Kelompok Dasar A",
      deskripsi: "Jadwal Minggu pagi",
      jadwal: JSON.stringify([{ hari: "Minggu", jam_mulai: "08:00", jam_selesai: "09:30" }]),
      kapasitas: 15
    }
  })
  console.log("Groups created.")

  // 1. Create Siswa 1: Ahmad Zaky (Registered Jan 2026)
  const siswa1 = await prisma.siswa.create({
    data: {
      nis: "202601001",
      nama: "Ahmad Zaky",
      status: StatusSiswa.Aktif,
      tanggalDaftar: new Date("2026-01-10"),
      whatsapp: "081234567890",
      jenisKelamin: Gender.Laki_laki,
      ttl: "Jakarta, 12 Januari 2000",
      alamat: "Jl. Melati No. 12, Jakarta",
      namaAyah: "Sulaiman",
      hpAyah: "081234567891",
      namaIbu: "Aisyah",
      hpIbu: "081234567892",
      periodeId: period.id
    }
  })

  await prisma.siswaKelas.create({
    data: {
      siswaNis: siswa1.nis,
      kelasId: classLanjutan.id
    }
  })

  await prisma.siswaKelompok.create({
    data: {
      siswaNis: siswa1.nis,
      kelompokId: groupLanjutan.id
    }
  })

  // 2. Create Siswa 2: Siti Rahmah (Registered Mar 2026)
  const siswa2 = await prisma.siswa.create({
    data: {
      nis: "202603001",
      nama: "Siti Rahmah",
      status: StatusSiswa.Aktif,
      tanggalDaftar: new Date("2026-03-05"),
      whatsapp: "082345678901",
      jenisKelamin: Gender.Perempuan,
      ttl: "Bandung, 5 Maret 2002",
      alamat: "Jl. Mawar No. 4, Bandung",
      namaAyah: "Hasan",
      hpAyah: "082345678902",
      namaIbu: "Fatimah",
      hpIbu: "082345678903",
      periodeId: period.id
    }
  })

  await prisma.siswaKelas.create({
    data: {
      siswaNis: siswa2.nis,
      kelasId: classDasar.id
    }
  })

  await prisma.siswaKelompok.create({
    data: {
      siswaNis: siswa2.nis,
      kelompokId: groupDasar.id
    }
  })

  // 3. Create Siswa 3: Fathur Rahman (Registered Jun 2026)
  const siswa3 = await prisma.siswa.create({
    data: {
      nis: "202606001",
      nama: "Fathur Rahman",
      status: StatusSiswa.Aktif,
      tanggalDaftar: new Date("2026-06-01"),
      whatsapp: "083456789012",
      jenisKelamin: Gender.Laki_laki,
      ttl: "Semarang, 10 September 1999",
      alamat: "Jl. Kenanga No. 5, Semarang",
      namaAyah: "Ahmad",
      hpAyah: "083456789013",
      namaIbu: "Khadijah",
      hpIbu: "083456789014",
      periodeId: period.id
    }
  })

  await prisma.siswaKelas.create({
    data: {
      siswaNis: siswa3.nis,
      kelasId: classLanjutan.id
    }
  })

  await prisma.siswaKelompok.create({
    data: {
      siswaNis: siswa3.nis,
      kelompokId: groupLanjutan.id
    }
  })

  console.log("Students created. Seeding payments...")

  // ==========================================
  // PAYMENTS FOR SISWA 1 (Ahmad Zaky)
  // ==========================================
  
  // Payment Jan 2026 - Tervalidasi
  const payZaky1 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260115-0001",
      nis: siswa1.nis,
      total: 150000,
      keterangan: "SPP Januari 2026",
      tanggal: new Date("2026-01-15T10:00:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-01-16T08:30:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payZaky1.id,
      item: "SPP Januari 2026",
      bulan: "Januari 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payZaky1.id,
      nis: siswa1.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan Januari tervalidasi"
    }
  })

  // Payment Feb 2026 - Tervalidasi
  const payZaky2 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260210-0002",
      nis: siswa1.nis,
      total: 150000,
      keterangan: "SPP Februari 2026",
      tanggal: new Date("2026-02-10T14:20:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-02-11T09:00:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payZaky2.id,
      item: "SPP Februari 2026",
      bulan: "Februari 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payZaky2.id,
      nis: siswa1.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan Februari tervalidasi"
    }
  })

  // Payment Mar 2026 - Menunggu Verifikasi
  const payZaky3 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260312-0003",
      nis: siswa1.nis,
      total: 150000,
      keterangan: "SPP Maret 2026",
      tanggal: new Date("2026-03-12T11:05:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Menunggu
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payZaky3.id,
      item: "SPP Maret 2026",
      bulan: "Maret 2026",
      tahun: 2026,
      nominal: 150000
    }
  })

  // Payment Apr 2026 - Ditolak
  const payZaky4 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260408-0004",
      nis: siswa1.nis,
      total: 150000,
      keterangan: "SPP April 2026",
      tanggal: new Date("2026-04-08T09:00:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Ditolak,
      rejectedBy: "Bendahara Utama",
      rejectedAt: new Date("2026-04-09T10:00:00Z"),
      catatan: "Bukti transfer buram/tidak terbaca. Mohon unggah kembali."
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payZaky4.id,
      item: "SPP April 2026",
      bulan: "April 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "reject_pembayaran",
      pembayaranId: payZaky4.id,
      nis: siswa1.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Bukti transfer buram/tidak terbaca. Mohon unggah kembali."
    }
  })


  // ==========================================
  // PAYMENTS FOR SISWA 2 (Siti Rahmah)
  // ==========================================

  // Payment Mar 2026 - Tervalidasi
  const payRahmah1 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260310-0005",
      nis: siswa2.nis,
      total: 150000,
      keterangan: "SPP Maret 2026",
      tanggal: new Date("2026-03-10T16:00:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-03-11T14:00:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payRahmah1.id,
      item: "SPP Maret 2026",
      bulan: "Maret 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payRahmah1.id,
      nis: siswa2.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan Maret tervalidasi"
    }
  })

  // Payment Apr 2026 - Tervalidasi
  const payRahmah2 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260405-0006",
      nis: siswa2.nis,
      total: 150000,
      keterangan: "SPP April 2026",
      tanggal: new Date("2026-04-05T08:15:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-04-06T09:30:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payRahmah2.id,
      item: "SPP April 2026",
      bulan: "April 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payRahmah2.id,
      nis: siswa2.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan April tervalidasi"
    }
  })

  // Payment Mei 2026 - Tervalidasi
  const payRahmah3 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260505-0007",
      nis: siswa2.nis,
      total: 150000,
      keterangan: "SPP Mei 2026",
      tanggal: new Date("2026-05-05T13:40:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-05-06T11:00:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payRahmah3.id,
      item: "SPP Mei 2026",
      bulan: "Mei 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payRahmah3.id,
      nis: siswa2.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan Mei tervalidasi"
    }
  })


  // ==========================================
  // PAYMENTS FOR SISWA 3 (Fathur Rahman)
  // ==========================================

  // Payment Jun 2026 - Tervalidasi
  const payFathur1 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260603-0008",
      nis: siswa3.nis,
      total: 150000,
      keterangan: "SPP Juni 2026",
      tanggal: new Date("2026-06-03T09:30:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Tervalidasi,
      validatedBy: "Bendahara Utama",
      validatedAt: new Date("2026-06-04T10:00:00Z")
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payFathur1.id,
      item: "SPP Juni 2026",
      bulan: "Juni 2026",
      tahun: 2026,
      nominal: 150000
    }
  })
  await prisma.auditLog.create({
    data: {
      action: "validate_pembayaran",
      pembayaranId: payFathur1.id,
      nis: siswa3.nis,
      performedByName: "Bendahara Utama",
      performedByEmail: "bendahara@tahsin.com",
      catatan: "Pembayaran bulan Juni tervalidasi"
    }
  })

  // Payment Jul 2026 - Menunggu Verifikasi
  const payFathur2 = await prisma.pembayaran.create({
    data: {
      id: "TRX-20260705-0009",
      nis: siswa3.nis,
      total: 150000,
      keterangan: "SPP Juli 2026",
      tanggal: new Date("2026-07-05T14:15:00Z"),
      buktiPath: "https://res.cloudinary.com/dvzkthbqw/image/upload/v1700000000/bukti_transfer_dummy.jpg",
      status: StatusPembayaran.Menunggu
    }
  })
  await prisma.detailPembayaran.create({
    data: {
      pembayaranId: payFathur2.id,
      item: "SPP Juli 2026",
      bulan: "Juli 2026",
      tahun: 2026,
      nominal: 150000
    }
  })

  console.log("Seeding dummy payments completed successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
