import { PrismaClient, Gender, StatusSiswa, StatusPembayaran } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

const seedDir = path.join(process.cwd(), '.data-seed', 'data', 'tahfidz');

const INDO_MONTHS: Record<string, number> = {
  'JANUARI': 0, 'FEBRUARI': 1, 'MARET': 2, 'APRIL': 3, 'MEI': 4, 'JUNI': 5,
  'JULI': 6, 'AGUSTUS': 7, 'SEPTEMBER': 8, 'OKTOBER': 9, 'NOVEMBER': 10, 'DESEMBER': 11
};

function getFiles(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getFiles(filePath, fileList);
    } else if (file.endsWith('.csv')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

function parseBatchTitle(titleStr: string, folderYear: string) {
  const clean = titleStr.replace(/REKAP PEMBAYARAN SPP ANGKATAN/i, '').trim();
  const parts = clean.split(/\s+/);
  const monthName = parts[0] ? parts[0].toUpperCase() : 'JANUARI';
  let year = parseInt(folderYear, 10);
  if (parts[1]) {
    let yStr = parts[1];
    if (yStr.length === 2) yStr = '20' + yStr;
    const parsedY = parseInt(yStr, 10);
    if (!isNaN(parsedY)) year = parsedY;
  }
  return { monthName, monthIdx: INDO_MONTHS[monthName] ?? 0, year };
}

function parseAmount(valStr: string): number {
  if (!valStr) return 0;
  const numStr = valStr.replace(/[^0-9]/g, '');
  return parseInt(numStr, 10) || 0;
}

function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

async function main() {
  console.log('🚀 Memulai Seeding Data Tahfidz (2024-2026)...');

  // 1. Dapatkan atau Buat Kelas "Program Tahfidz Al-Qur'an"
  let kelasTahfidz = await prisma.kelas.findUnique({
    where: { slug: 'tahfidz' }
  });

  if (!kelasTahfidz) {
    kelasTahfidz = await prisma.kelas.create({
      data: {
        nama: "Program Tahfidz Al-Qur'an",
        slug: 'tahfidz',
        deskripsi: 'Program Penghafal Al-Qur\'an Lembaga Rumah Tahsin Al Fatih',
        biaya: 150000,
        kapasitas: 500,
        aktif: true
      }
    });
    console.log(`✅ Membuat Master Kelas: ${kelasTahfidz.nama}`);
  } else {
    console.log(`ℹ️ Menggunakan Master Kelas Terdaftar: ${kelasTahfidz.nama}`);
  }

  const csvFiles = getFiles(seedDir);
  console.log(`📁 Ditemukan ${csvFiles.length} file CSV rekap Tahfidz.`);

  const nisSeen = new Set<string>();
  const kelompokMap = new Map<string, string>(); // kelompokCode -> kelompokId
  const periodMap = new Map<string, string>();   // periodKey -> periodId

  let generatedNisCounter = 900;
  let totalSiswaInserted = 0;
  let totalPaymentsInserted = 0;

  for (const filePath of csvFiles) {
    const relPath = path.relative(seedDir, filePath);
    const folderYear = relPath.split(path.sep)[0];
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split(/\r?\n/);

    const batchTitle = lines[0] ? lines[0].split(',')[0].trim() : '';
    const batchInfo = parseBatchTitle(batchTitle, folderYear);
    const periodKey = `Angkatan ${batchInfo.monthName} ${batchInfo.year}`;

    // A. Buat PeriodePendaftaran
    if (!periodMap.has(periodKey)) {
      const startDate = new Date(Date.UTC(batchInfo.year, batchInfo.monthIdx, 1));
      const existingPeriod = await prisma.periodePendaftaran.findFirst({
        where: { nama: periodKey }
      });

      let periodId = existingPeriod?.id;
      if (!existingPeriod) {
        const newPeriod = await prisma.periodePendaftaran.create({
          data: {
            nama: periodKey,
            tanggalMulai: startDate,
            bulanMulaiSpp: startDate,
            aktif: false
          }
        });
        periodId = newPeriod.id;
      }
      periodMap.set(periodKey, periodId!);
    }

    const currentPeriodId = periodMap.get(periodKey)!;
    let monthHeadersWithYear: Array<{
      colIdxDate: number;
      colIdxAmount: number;
      monthName: string;
      monthIdx: number;
      year: number;
    }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(',');

      if (cols[0]?.trim() === 'NO' && cols[1]?.trim() === 'NIS' && cols[2]?.trim() === 'NAMA') {
        monthHeadersWithYear = [];
        let currentYear = batchInfo.year;
        let prevMonthIdx = -1;

        for (let c = 4; c < cols.length; c += 2) {
          const mName = cols[c]?.trim().toUpperCase();
          if (mName && INDO_MONTHS[mName] !== undefined) {
            const mIdx = INDO_MONTHS[mName];
            if (prevMonthIdx !== -1 && mIdx < prevMonthIdx) {
              currentYear++;
            }
            prevMonthIdx = mIdx;
            monthHeadersWithYear.push({
              colIdxDate: c,
              colIdxAmount: c + 1,
              monthName: mName,
              monthIdx: mIdx,
              year: currentYear
            });
          }
        }
      }

      const noVal = cols[0]?.trim();
      let nisVal = cols[1]?.trim();
      const namaVal = cols[2]?.trim();
      const kelompokVal = cols[3]?.trim() || 'T-DEFAULT';

      if (/^\d+$/.test(noVal) && namaVal && namaVal !== 'NAMA') {
        // B. Buat Kelompok Belajar
        if (!kelompokMap.has(kelompokVal)) {
          const groupName = `Kelompok ${kelompokVal}`;
          const existingGroup = await prisma.kelompok.findFirst({
            where: { kelasId: kelasTahfidz.id, nama: groupName }
          });

          let groupId = existingGroup?.id;
          if (!existingGroup) {
            const newGroup = await prisma.kelompok.create({
              data: {
                kelasId: kelasTahfidz.id,
                nama: groupName,
                prefixNis: kelompokVal,
                kapasitas: 30
              }
            });
            groupId = newGroup.id;
          }
          kelompokMap.set(kelompokVal, groupId!);
        }

        const currentGroupId = kelompokMap.get(kelompokVal)!;

        // C. Clean & Resolve NIS Collision / Missing NIS
        if (!nisVal) {
          generatedNisCounter++;
          nisVal = `SEED-${kelompokVal}-${generatedNisCounter}`;
        } else if (nisSeen.has(nisVal)) {
          generatedNisCounter++;
          nisVal = `${nisVal}-D${generatedNisCounter}`;
        }
        nisSeen.add(nisVal);

        const cleanNamaSantri = cleanName(namaVal);
        const startDate = new Date(Date.UTC(batchInfo.year, batchInfo.monthIdx, 1));

        // D. Upsert Data Siswa
        const existingSiswa = await prisma.siswa.findUnique({
          where: { nis: nisVal }
        });

        if (!existingSiswa) {
          await prisma.siswa.create({
            data: {
              nis: nisVal,
              nama: cleanNamaSantri,
              status: StatusSiswa.Aktif,
              jenisKelamin: Gender.Perempuan,
              tanggalDaftar: startDate,
              bulanMulaiSpp: startDate,
              whatsapp: '081200000000',
              ttl: 'N/A (Data Seed)',
              alamat: 'Rumah Tahsin Al Fatih',
              periodeId: currentPeriodId,
              siswaKelas: {
                create: { kelasId: kelasTahfidz.id }
              },
              siswaKelompok: {
                create: { kelompokId: currentGroupId }
              }
            }
          });
          totalSiswaInserted++;
        }

        // E. Process Payments & DetailPembayaran
        for (const mCol of monthHeadersWithYear) {
          const dateCell = cols[mCol.colIdxDate]?.trim();
          const amountCell = cols[mCol.colIdxAmount]?.trim();
          const amount = parseAmount(amountCell);

          if (amount > 0 && dateCell && !dateCell.toUpperCase().includes('BELUM')) {
            const payDate = new Date(Date.UTC(mCol.year, mCol.monthIdx, 15));
            const trxId = `TRX-${nisVal}-${mCol.year}${String(mCol.monthIdx + 1).padStart(2, '0')}`;

            // Check if payment already exists
            const existingPay = await prisma.pembayaran.findUnique({
              where: { id: trxId }
            });

            if (!existingPay) {
              await prisma.pembayaran.create({
                data: {
                  id: trxId,
                  nis: nisVal,
                  total: amount,
                  tanggal: payDate,
                  status: StatusPembayaran.Tervalidasi,
                  validatedBy: 'system_seeder',
                  validatedAt: payDate,
                  keterangan: `Import Rekap ${batchInfo.monthName} ${batchInfo.year}`,
                  detailPembayaran: {
                    create: {
                      item: 'SPP Bulanan Tahfidz',
                      bulan: mCol.monthName,
                      tahun: mCol.year,
                      nominal: amount,
                      kelasId: kelasTahfidz.id
                    }
                  }
                }
              });
              totalPaymentsInserted++;
            }
          }
        }
      }
    }
  }

  console.log('\n🎉 SEEDING DATA TAHFIDZ SELESAI!');
  console.log(`-----------------------------------`);
  console.log(`✨ Periode Pendaftaran: ${periodMap.size}`);
  console.log(`✨ Kelompok Belajar: ${kelompokMap.size}`);
  console.log(`✨ Total Siswa Baru: ${totalSiswaInserted}`);
  console.log(`✨ Total Transaksi SPP: ${totalPaymentsInserted}`);
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
