import { prisma } from "../src/lib/prisma"

const INDONESIAN_MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
]

const MALE_NAMES = [
  "Ahmad Fauzi", "Budi Santoso", "Muhammad Rizky", "Hendra Wijaya", "Fajar Ramadhan",
  "Eko Prasetyo", "Andi Pratama", "Dimas Setiawan", "Dedi Kurniawan", "Agus Budiman",
  "Rifan Hidayat", "Bagus Triono", "Taufik Hidayat", "Bayu Skak", "Giri Pratama"
]

const FEMALE_NAMES = [
  "Siti Nurhaliza", "Aisyah Az-Zahra", "Dewi Lestari", "Rina Sukma", "Dian Sastro",
  "Nabila Putri", "Laila Majnun", "Fitriani Utami", "Nurul Hidayah", "Sri Wahyuni",
  "Tuti Alawiyah", "Wulan Guritno", "Indah Permata", "Maya Septha", "Zahra Amalia"
]

async function main() {
  console.log("🧹 Membersihkan seluruh data database (kecuali User)...")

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

  console.log("✅ Database dibersihkan.\n")

  console.log("🌱 Membuat Periode Pendaftaran & Kelas...")

  const currentYear = 2026
  const currentMonthIdx = 7 // Juli 2026 (Bulan saat ini)

  // 1. Create All 12 Periode / Angkatan (Based on Official Schedule Table)
  const periodConfigs = [
    {
      nama: "Angkatan 50/26 (Februari 2026)",
      tanggalMulai: new Date("2024-12-15"),
      tanggalSelesai: new Date("2026-01-16"),
      tanggalTemuPerdana: new Date("2026-01-18"),
      tanggalKelasPerdana: new Date("2026-01-27"),
      bulanMulaiSpp: new Date("2026-01-01"),
      aktif: false
    },
    {
      nama: "Angkatan 51/27 (Maret 2026)",
      tanggalMulai: new Date("2026-01-19"),
      tanggalSelesai: new Date("2026-02-13"),
      tanggalTemuPerdana: new Date("2026-02-15"),
      tanggalKelasPerdana: new Date("2026-02-24"),
      bulanMulaiSpp: new Date("2026-02-01"),
      aktif: false
    },
    {
      nama: "Angkatan 52/28 (April 2026)",
      tanggalMulai: new Date("2026-02-16"),
      tanggalSelesai: new Date("2026-03-13"),
      tanggalTemuPerdana: new Date("2026-03-15"),
      tanggalKelasPerdana: new Date("2026-04-07"),
      bulanMulaiSpp: new Date("2026-04-01"),
      aktif: false
    },
    {
      nama: "Angkatan 53 (Mei 2026)",
      tanggalMulai: new Date("2026-03-30"),
      tanggalSelesai: new Date("2026-04-24"),
      tanggalTemuPerdana: new Date("2026-04-26"),
      tanggalKelasPerdana: new Date("2026-05-05"),
      bulanMulaiSpp: new Date("2026-05-01"),
      aktif: false
    },
    {
      nama: "Angkatan 54 (Juni 2026)",
      tanggalMulai: new Date("2026-04-27"),
      tanggalSelesai: new Date("2026-05-22"),
      tanggalTemuPerdana: new Date("2026-05-24"),
      tanggalKelasPerdana: new Date("2026-06-09"),
      bulanMulaiSpp: new Date("2026-06-01"),
      aktif: false
    },
    {
      nama: "Angkatan 55 (Juli 2026)",
      tanggalMulai: new Date("2026-06-01"),
      tanggalSelesai: new Date("2026-06-26"),
      tanggalTemuPerdana: new Date("2026-06-28"),
      tanggalKelasPerdana: new Date("2026-07-07"),
      bulanMulaiSpp: new Date("2026-07-01"),
      aktif: false
    },
    {
      nama: "Angkatan 56 (Agustus 2026)",
      tanggalMulai: new Date("2026-06-29"),
      tanggalSelesai: new Date("2026-07-24"),
      tanggalTemuPerdana: new Date("2026-07-26"),
      tanggalKelasPerdana: new Date("2026-08-04"),
      bulanMulaiSpp: new Date("2026-08-01"),
      aktif: false
    },
    {
      nama: "Angkatan 57 (September 2026)",
      tanggalMulai: new Date("2026-07-27"),
      tanggalSelesai: new Date("2026-08-21"),
      tanggalTemuPerdana: new Date("2026-08-23"),
      tanggalKelasPerdana: new Date("2026-09-01"),
      bulanMulaiSpp: new Date("2026-09-01"),
      aktif: true
    },
    {
      nama: "Angkatan 58 (Oktober 2026)",
      tanggalMulai: new Date("2026-08-24"),
      tanggalSelesai: new Date("2026-09-18"),
      tanggalTemuPerdana: new Date("2026-09-20"),
      tanggalKelasPerdana: new Date("2026-10-06"),
      bulanMulaiSpp: new Date("2026-10-01"),
      aktif: false
    },
    {
      nama: "Angkatan 59 (November 2026)",
      tanggalMulai: new Date("2026-09-21"),
      tanggalSelesai: new Date("2026-10-23"),
      tanggalTemuPerdana: new Date("2026-10-25"),
      tanggalKelasPerdana: new Date("2026-11-03"),
      bulanMulaiSpp: new Date("2026-11-01"),
      aktif: false
    },
    {
      nama: "Angkatan 60 (Desember 2026)",
      tanggalMulai: new Date("2026-10-26"),
      tanggalSelesai: new Date("2026-11-20"),
      tanggalTemuPerdana: new Date("2026-11-22"),
      tanggalKelasPerdana: new Date("2026-12-01"),
      bulanMulaiSpp: new Date("2026-12-01"),
      aktif: false
    },
    {
      nama: "Angkatan 61 (Januari 2027)",
      tanggalMulai: new Date("2026-11-23"),
      tanggalSelesai: new Date("2026-12-18"),
      tanggalTemuPerdana: new Date("2026-12-20"),
      tanggalKelasPerdana: new Date("2027-01-05"),
      bulanMulaiSpp: new Date("2027-01-01"),
      aktif: false
    }
  ]

  const periodMap = new Map<string, any>()
  for (const cfg of periodConfigs) {
    const p = await prisma.periodePendaftaran.create({ data: cfg })
    periodMap.set(cfg.nama, p)
  }

  const periode = periodMap.get("Angkatan 57 (September 2026)")

  // 2. Create Kelas
  // Kelas Biasa 1: Tahsin Dasar
  const tahsinDasar = await prisma.kelas.create({
    data: {
      nama: "Tahsin Dasar",
      slug: "tahsin-dasar",
      deskripsi: "Kelas Tahsin tingkat dasar untuk memperbaiki makhraj & tajwid awal.",
      biaya: 150000,
      kapasitas: 45,
      jadwal: ["Senin", "Rabu"],
      aktif: true,
      periodeId: periode.id,
      formSchema: [
        { id: "nama", label: "Nama Lengkap", type: "text", required: true },
        { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true },
        { id: "whatsapp", label: "Nomor WhatsApp", type: "text", required: true }
      ]
    }
  })

  // Kelas Biasa 2: Tahsin Tahfidz
  const tahsinTahfidz = await prisma.kelas.create({
    data: {
      nama: "Tahsin Tahfidz",
      slug: "tahsin-tahfidz",
      deskripsi: "Kelas gabungan perbaikan bacaan dan hafalan Al-Qur'an.",
      biaya: 180000,
      kapasitas: 45,
      jadwal: ["Selasa", "Kamis"],
      aktif: true,
      periodeId: periode.id,
      formSchema: [
        { id: "nama", label: "Nama Lengkap", type: "text", required: true },
        { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true },
        { id: "whatsapp", label: "Nomor WhatsApp", type: "text", required: true }
      ]
    }
  })

  // Kelas Tingkat Lanjutan: Kelas Lanjutan
  const kelasLanjutan = await prisma.kelas.create({
    data: {
      nama: "Kelas Lanjutan",
      slug: "kelas-lanjutan",
      deskripsi: "Kelas tingkat lanjutan untuk santri yang telah lulus kelas Tahsin Dasar / Tahfidz.",
      biaya: 200000,
      kapasitas: 45,
      jadwal: ["Sabtu", "Minggu"],
      aktif: false, // Auto nonaktif untuk kelas lanjutan
      periodeId: periode.id,
      formSchema: [
        { id: "nama", label: "Nama Lengkap", type: "text", required: true },
        { id: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"], required: true }
      ]
    }
  })

  // Link Prerequisites
  await (prisma as any).kelasPrerequisite.createMany({
    data: [
      { childKelasId: kelasLanjutan.id, parentKelasId: tahsinDasar.id },
      { childKelasId: kelasLanjutan.id, parentKelasId: tahsinTahfidz.id }
    ]
  })

  console.log("✓ Kelas Tahsin Dasar, Tahsin Tahfidz, dan Kelas Lanjutan berhasil dibuat.")

  console.log("\n🌱 Membuat 3 Kelompok per Kelas (Total 9 Kelompok)...")

  // Group Definitions: Each group has a designated registration month in 2026
  const groupSpecs = [
    // Tahsin Dasar Groups
    { kelas: tahsinDasar, name: "Tahsin Dasar - Kelompok 1", prefix: "TD1-2026-", month: 1 }, // Jan 2026
    { kelas: tahsinDasar, name: "Tahsin Dasar - Kelompok 2", prefix: "TD2-2026-", month: 2 }, // Feb 2026
    { kelas: tahsinDasar, name: "Tahsin Dasar - Kelompok 3", prefix: "TD3-2026-", month: 3 }, // Mar 2026

    // Tahsin Tahfidz Groups
    { kelas: tahsinTahfidz, name: "Tahsin Tahfidz - Kelompok 1", prefix: "TT1-2026-", month: 1 }, // Jan 2026
    { kelas: tahsinTahfidz, name: "Tahsin Tahfidz - Kelompok 2", prefix: "TT2-2026-", month: 2 }, // Feb 2026
    { kelas: tahsinTahfidz, name: "Tahsin Tahfidz - Kelompok 3", prefix: "TT3-2026-", month: 4 }, // Apr 2026

    // Kelas Lanjutan Groups
    { kelas: kelasLanjutan, name: "Kelas Lanjutan - Kelompok 1", prefix: "KL1-2026-", month: 2 }, // Feb 2026
    { kelas: kelasLanjutan, name: "Kelas Lanjutan - Kelompok 2", prefix: "KL2-2026-", month: 3 }, // Mar 2026
    { kelas: kelasLanjutan, name: "Kelas Lanjutan - Kelompok 3", prefix: "KL3-2026-", month: 5 }, // Mei 2026
  ]

  let maleIndex = 0
  let femaleIndex = 0
  let totalStudentsCreated = 0

  for (let gIdx = 0; gIdx < groupSpecs.length; gIdx++) {
    const spec = groupSpecs[gIdx]

    const kelompok = await prisma.kelompok.create({
      data: {
        kelasId: spec.kelas.id,
        nama: spec.name,
        deskripsi: `Kelompok ${gIdx + 1} (${INDONESIAN_MONTHS[spec.month - 1]} ${currentYear})`,
        jadwal: spec.kelas.jadwal as any,
        kapasitas: 15,
        prefixNis: spec.prefix,
        lastSeq: 3
      }
    })

    console.log(`  ➔ Kelompok Dibuat: ${spec.name} (Bulan Pendaftaran: ${INDONESIAN_MONTHS[spec.month - 1]} ${currentYear})`)

    // Create 3 students for this group in the SAME registration month
    for (let s = 1; s <= 3; s++) {
      totalStudentsCreated++
      const seqStr = String(s).padStart(3, "0")
      const nis = `${spec.prefix}${seqStr}`
      const isMale = (totalStudentsCreated % 2 === 1)
      const nama = isMale ? MALE_NAMES[maleIndex++ % MALE_NAMES.length] : FEMALE_NAMES[femaleIndex++ % FEMALE_NAMES.length]
      const jenisKelamin = isMale ? ("Laki_laki" as const) : ("Perempuan" as const)

      const regDay = 5 + (s * 3) // e.g. 8th, 11th, 14th of the group's month
      const regMonthStr = String(spec.month).padStart(2, "0")
      const regDayStr = String(regDay).padStart(2, "0")
      const registrationDate = new Date(`${currentYear}-${regMonthStr}-${regDayStr}T08:00:00Z`)

      // Create Siswa
      await prisma.siswa.create({
        data: {
          nis: nis,
          nama: nama,
          status: "Aktif",
          tanggalDaftar: registrationDate,
          whatsapp: `0812${String(totalStudentsCreated).padStart(8, "0")}`,
          jenisKelamin: jenisKelamin,
          ttl: `${isMale ? "Jakarta" : "Bandung"}, 15 Mei 1999`,
          alamat: `Jl. Melati No. ${totalStudentsCreated}, Indonesia`,
          periodeId: periode.id,
          bulanMulaiSpp: periode.bulanMulaiSpp || registrationDate,
          formData: {
            nama: nama,
            jenisKelamin: isMale ? "Laki-laki" : "Perempuan",
            whatsapp: `0812${String(totalStudentsCreated).padStart(8, "0")}`,
            alamat: `Jl. Melati No. ${totalStudentsCreated}, Indonesia`
          }
        }
      })

      // Link Siswa to Kelas
      await prisma.siswaKelas.create({
        data: {
          siswaNis: nis,
          kelasId: spec.kelas.id
        }
      })

      // Link Siswa to Kelompok
      await prisma.siswaKelompok.create({
        data: {
          siswaNis: nis,
          kelompokId: kelompok.id
        }
      })

      // 💳 Financial Data Creation (Up to current month: July / Month 7)
      // Initial Infaq / Pendaftaran Payment
      const payRegId = `PAY-${nis}-REG`
      await prisma.pembayaran.create({
        data: {
          id: payRegId,
          nis: nis,
          total: 100000,
          keterangan: "Biaya Pendaftaran Awal",
          tanggal: registrationDate,
          status: "Tervalidasi",
          validatedBy: "Admin System",
          validatedAt: registrationDate,
          pengirim: nama,
          detailPembayaran: {
            create: [
              {
                item: "Biaya Pendaftaran",
                bulan: INDONESIAN_MONTHS[spec.month - 1],
                tahun: currentYear,
                nominal: 100000
              }
            ]
          }
        }
      })

      // Determine unpaid months before current month (July / Month 7)
      // Randomly assign arrears:
      // totalStudentsCreated % 4 === 1 -> 1 month arrears (Juli unpaid)
      // totalStudentsCreated % 4 === 2 -> 2 months arrears (Juni & Juli unpaid)
      // totalStudentsCreated % 4 === 3 -> 1 month pending verification (Juli status Menunggu)
      // totalStudentsCreated % 4 === 0 -> 0 arrears (Fully paid up to July)
      let unpaidMonthsCount = 0
      let pendingVerification = false

      if (totalStudentsCreated % 4 === 1) {
        unpaidMonthsCount = 1 // 1 month arrears
      } else if (totalStudentsCreated % 4 === 2) {
        unpaidMonthsCount = 2 // 2 months arrears
      } else if (totalStudentsCreated % 4 === 3) {
        pendingVerification = true // Current month is pending verification
      }

      // Generate SPP payments for each month from registration month up to current month (Month 7 / July)
      for (let m = spec.month; m <= currentMonthIdx; m++) {
        const monthName = INDONESIAN_MONTHS[m - 1]
        const mStr = String(m).padStart(2, "0")
        const payDate = new Date(`${currentYear}-${mStr}-10T10:00:00Z`)

        const isUnpaid = (currentMonthIdx - m) < unpaidMonthsCount

        if (isUnpaid) {
          // Leave unpaid to represent arrears/menunggak
          continue
        }

        const isPending = (m === currentMonthIdx && pendingVerification)

        const paySppId = `PAY-${nis}-SPP-${m}`
        await prisma.pembayaran.create({
          data: {
            id: paySppId,
            nis: nis,
            total: spec.kelas.biaya,
            keterangan: `Pembayaran SPP ${monthName} ${currentYear}`,
            tanggal: payDate,
            status: isPending ? "Menunggu" : "Tervalidasi",
            validatedBy: isPending ? null : "Bendahara Utama",
            validatedAt: isPending ? null : payDate,
            pengirim: nama,
            detailPembayaran: {
              create: [
                {
                  item: "SPP",
                  bulan: `${monthName} ${currentYear}`,
                  tahun: currentYear,
                  nominal: spec.kelas.biaya
                }
              ]
            }
          }
        })
      }
    }
  }

  console.log(`\n✓ Total ${totalStudentsCreated} siswa aktif dibuat. Data keuangan SPP dari bulan pendaftaran hingga bulan Juli 2026 berhasil diproduksi (termasuk variasi tunggakan 1-2 bulan).`)

  console.log("\n🌱 Membuat Data Pendaftaran Dinamis (1 Pendaftar per Status)...")

  const registrants = [
    {
      id: "REG-2026-001",
      kelasId: tahsinDasar.id,
      biaya: 150000,
      status: "Menunggu_Pembayaran" as const,
      formData: {
        nama: "Pratama Arhan",
        jenisKelamin: "Laki-laki",
        whatsapp: "089911223301",
        alamat: "Jl. Pemuda No. 1"
      },
      submittedAt: new Date(`${currentYear}-06-01T08:00:00Z`)
    },
    {
      id: "REG-2026-002",
      kelasId: tahsinTahfidz.id,
      biaya: 180000,
      status: "Menunggu_Verifikasi" as const,
      buktiPath: "/uploads/bukti-transfer-002.jpg",
      formData: {
        nama: "Raisa Andriana",
        jenisKelamin: "Perempuan",
        whatsapp: "089911223302",
        alamat: "Jl. Sudirman No. 45"
      },
      submittedAt: new Date(`${currentYear}-06-02T09:15:00Z`)
    },
    {
      id: "REG-2026-003",
      kelasId: tahsinDasar.id,
      biaya: 150000,
      status: "Disetujui" as const,
      buktiPath: "/uploads/bukti-transfer-003.jpg",
      formData: {
        nama: "Asnawi Mangkualam",
        jenisKelamin: "Laki-laki",
        whatsapp: "089911223303",
        alamat: "Jl. Veteran No. 12"
      },
      submittedAt: new Date(`${currentYear}-06-03T10:00:00Z`),
      approvedAt: new Date(`${currentYear}-06-03T11:00:00Z`),
      approvedBy: "Admin System"
    },
    {
      id: "REG-2026-004",
      kelasId: tahsinTahfidz.id,
      biaya: 180000,
      status: "Ditolak" as const,
      buktiPath: "/uploads/bukti-transfer-004.jpg",
      formData: {
        nama: "Isyana Sarasvati",
        jenisKelamin: "Perempuan",
        whatsapp: "089911223304",
        alamat: "Jl. Riau No. 8"
      },
      submittedAt: new Date(`${currentYear}-06-04T14:00:00Z`),
      rejectedAt: new Date(`${currentYear}-06-04T15:00:00Z`),
      rejectedBy: "Bendahara Utama",
      alasanTolak: "Bukti pembayaran tidak sah / buram"
    },
    {
      id: "REG-2026-005",
      kelasId: tahsinDasar.id,
      biaya: 150000,
      status: "Revisi_Diperlukan" as const,
      buktiPath: "/uploads/bukti-transfer-005.jpg",
      formData: {
        nama: "Chelsea Islan",
        jenisKelamin: "Perempuan",
        whatsapp: "089911223305",
        alamat: "Jl. Diponegoro No. 20"
      },
      submittedAt: new Date(`${currentYear}-06-05T13:00:00Z`),
      revisiAt: new Date(`${currentYear}-06-05T14:00:00Z`),
      revisiCatatan: "Mohon melampirkan foto bukti transfer resmi bank."
    },
    {
      id: "REG-2026-006",
      kelasId: tahsinDasar.id,
      biaya: 150000,
      status: "Siswa_Aktif" as const,
      buktiPath: "/uploads/bukti-transfer-006.jpg",
      formData: {
        nama: "Ahmad Fauzi",
        jenisKelamin: "Laki-laki",
        whatsapp: "081200000001",
        alamat: "Jl. Melati No. 1, Indonesia"
      },
      submittedAt: new Date(`${currentYear}-01-05T08:00:00Z`),
      approvedAt: new Date(`${currentYear}-01-05T08:30:00Z`),
      approvedBy: "Admin System",
      akunGenerated: true,
      akunAt: new Date(`${currentYear}-01-05T09:00:00Z`),
      siswaNis: "TD1-2026-001"
    }
  ]

  for (const reg of registrants) {
    await prisma.pendaftarDinamis.create({
      data: {
        id: reg.id,
        kelasId: reg.kelasId,
        biaya: reg.biaya,
        status: reg.status,
        formData: reg.formData,
        buktiPath: reg.buktiPath || null,
        submittedAt: reg.submittedAt,
        approvedAt: reg.approvedAt || null,
        approvedBy: reg.approvedBy || null,
        rejectedAt: reg.rejectedAt || null,
        rejectedBy: reg.rejectedBy || null,
        alasanTolak: reg.alasanTolak || null,
        revisiAt: reg.revisiAt || null,
        revisiCatatan: reg.revisiCatatan || null,
        akunGenerated: reg.akunGenerated || false,
        akunAt: reg.akunAt || null,
        siswaNis: reg.siswaNis || null,
        periodeId: periode.id
      }
    })
  }

  console.log("✓ 6 Data pendaftaran dinamis (1 per status) berhasil dibuat.")

  console.log("\n🎉 RE-SEEDING DATA KEUANGAN HINGGA BULAN JULI 2026 SELESAI DENGAN SUKSES!")
}

main()
  .catch((e) => {
    console.error("❌ Error saat membuat seed data:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
