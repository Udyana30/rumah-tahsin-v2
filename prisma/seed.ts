import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'
import * as bcrypt from 'bcryptjs'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10)
  const bendaharaPassword = await bcrypt.hash('bendahara123', 10)

  // Buat User Admin Default
  const admin = await prisma.user.upsert({
    where: { email: 'admin@tahsin.com' },
    update: {},
    create: {
      email: 'admin@tahsin.com',
      name: 'Super Admin Tahsin',
      role: 'admin',
      passwordHash: adminPassword,
    },
  })

  // Buat User Bendahara Default
  const bendahara = await prisma.user.upsert({
    where: { email: 'bendahara@tahsin.com' },
    update: {},
    create: {
      email: 'bendahara@tahsin.com',
      name: 'Bendahara Utama',
      role: 'bendahara',
      passwordHash: bendaharaPassword,
    },
  })

  // Buat WhatsApp Settings Default
  await prisma.settingsWhatsApp.upsert({
    where: { id: 'whatsapp_config' },
    update: {},
    create: {
      id: 'whatsapp_config',
      adminPhone: '628123456789',
      templateSiswaKontak: "Assalamu'alaikum wr. wb. Data siswa atas nama {{nama}} telah berhasil dimasukkan ke kelas {{kelas}}.",
      templateRejection: "Assalamu'alaikum wr. wb. Pendaftaran atas nama {{nama}} untuk kelas {{kelas}} belum dapat disetujui karena: {{alasan}}.",
      templateInvoice: "Assalamu'alaikum wr. wb. Pembayaran SPP untuk {{nama}} senilai Rp{{total}} telah dikonfirmasi.",
      templateConfirm: "Assalamu'alaikum wr. wb. Terima kasih {{nama}}, pembayaran Anda sedang divalidasi oleh bendahara.",
      templateReminderSimple: "Assalamu'alaikum wr. wb. Diingatkan untuk tagihan SPP {{nama}} yang belum lunas.",
      templateReminderTable: "Assalamu'alaikum wr. wb. Rincian tunggakan SPP {{nama}} adalah sebagai berikut.",
    }
  })

  console.log('Seed data created successfully:')
  console.log('- Admin:', admin.email, '(password: admin123)')
  console.log('- Bendahara:', bendahara.email, '(password: bendahara123)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
