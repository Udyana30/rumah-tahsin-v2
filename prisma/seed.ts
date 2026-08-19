import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'
import * as bcrypt from 'bcryptjs'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  const masterAdminPassword = await bcrypt.hash('owner123', 10)
  const adminPassword = await bcrypt.hash('admin123', 10)
  const bendaharaPassword = await bcrypt.hash('bendahara123', 10)

  // Buat User Master Admin Default (Owner)
  const masterAdmin = await prisma.user.upsert({
    where: { email: 'owner@tahsin.com' },
    update: { role: 'master_admin' },
    create: {
      email: 'owner@tahsin.com',
      username: 'owner',
      name: 'Owner Utama',
      role: 'master_admin',
      passwordHash: masterAdminPassword,
      isActive: true,
    },
  })

  // Buat User Admin Default
  const admin = await prisma.user.upsert({
    where: { email: 'admin@tahsin.com' },
    update: {},
    create: {
      email: 'admin@tahsin.com',
      username: 'admin',
      name: 'Admin Tahsin',
      role: 'admin',
      passwordHash: adminPassword,
      isActive: true,
    },
  })

  // Buat User Bendahara Default
  const bendahara = await prisma.user.upsert({
    where: { email: 'bendahara@tahsin.com' },
    update: {},
    create: {
      email: 'bendahara@tahsin.com',
      username: 'bendahara',
      name: 'Bendahara Utama',
      role: 'bendahara',
      passwordHash: bendaharaPassword,
      isActive: true,
    },
  })

  await prisma.settingsWhatsApp.upsert({
    where: { id: 'whatsapp_config' },
    update: {
      adminPhone: '6285857831087',
      templateSiswaKontak: "Assalamu'alaikum {nama},",
      templateRejection: "Assalamu'alaikum {nama},\n\nMohon maaf, bukti pembayaran pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} di Rumah Tahsin Al Fatih ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan unggah kembali bukti transfer yang benar melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.",
      templateInvoice: "Assalamu'alaikum {nama},\n\nTerima kasih telah melakukan pendaftaran di kelas {kelas} di Rumah Tahsin Al Fatih.\n\nBerikut detail pendaftaran Anda:\n- ID Pendaftaran: {id_pendaftaran}\n- Nama Calon Siswa: {nama}\n- Kelas Tujuan: {kelas}\n- Total Pembayaran: {nominal}\n\nSilakan selesaikan pembayaran dan unggah bukti transfer melalui tautan pendaftaran berikut:\n{daftar_url}\n\nTerima kasih.",
      templateConfirm: "Assalamu'alaikum {nama}, kami dari panitia pendaftaran Rumah Tahsin Al Fatih ingin mengonfirmasi pendaftaran Anda.",
      templateReminderSimple: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan pengingat tagihan SPP yang belum diselesaikan:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Bulan Tunggakan SPP:*\n{bulan}\n\n*Total Tagihan: {nominal}* ({tunggakan_count} bulan)\n\nMohon untuk melakukan pembayaran dan mengunggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      templateReminderTable: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}* (NIS: {nis})\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan tagihan SPP yang belum diselesaikan untuk tahun {tahun}:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Rincian Tagihan SPP:*\n{tabel_tagihan}\n\nPembayaran via transfer ke:\nBank BSN *7088 2024 0001*\na.n. *Rumah Tahsin Al Fatih*\n\nSetelah transfer, mohon unggah bukti pembayaran melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      templateSppRejection: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nMohon maaf, pembayaran SPP untuk bulan *{bulan}* sejumlah *{nominal}* ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan lakukan pembayaran ulang dan unggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
    },
    create: {
      id: 'whatsapp_config',
      adminPhone: '6285857831087',
      templateSiswaKontak: "Assalamu'alaikum {nama},",
      templateRejection: "Assalamu'alaikum {nama},\n\nMohon maaf, bukti pembayaran pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} di Rumah Tahsin Al Fatih ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan unggah kembali bukti transfer yang benar melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.",
      templateInvoice: "Assalamu'alaikum {nama},\n\nTerima kasih telah melakukan pendaftaran di kelas {kelas} di Rumah Tahsin Al Fatih.\n\nBerikut detail pendaftaran Anda:\n- ID Pendaftaran: {id_pendaftaran}\n- Nama Calon Siswa: {nama}\n- Kelas Tujuan: {kelas}\n- Total Pembayaran: {nominal}\n\nSilakan selesaikan pembayaran dan unggah bukti transfer melalui tautan pendaftaran berikut:\n{daftar_url}\n\nTerima kasih.",
      templateConfirm: "Assalamu'alaikum {nama}, kami dari panitia pendaftaran Rumah Tahsin Al Fatih ingin mengonfirmasi pendaftaran Anda.",
      templateReminderSimple: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan pengingat tagihan SPP yang belum diselesaikan:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Bulan Tunggakan SPP:*\n{bulan}\n\n*Total Tagihan: {nominal}* ({tunggakan_count} bulan)\n\nMohon untuk melakukan pembayaran dan mengunggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      templateReminderTable: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}* (NIS: {nis})\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan tagihan SPP yang belum diselesaikan untuk tahun {tahun}:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Rincian Tagihan SPP:*\n{tabel_tagihan}\n\nPembayaran via transfer ke:\nBank BSN *7088 2024 0001*\na.n. *Rumah Tahsin Al Fatih*\n\nSetelah transfer, mohon unggah bukti pembayaran melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      templateSppRejection: "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nMohon maaf, pembayaran SPP untuk bulan *{bulan}* sejumlah *{nominal}* ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan lakukan pembayaran ulang dan unggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
    }
  })

  console.log('Seed data created successfully:')
  console.log('- Master Admin:', masterAdmin.email, '(username: owner / password: owner123)')
  console.log('- Admin:', admin.email, '(username: admin / password: admin123)')
  console.log('- Bendahara:', bendahara.email, '(username: bendahara / password: bendahara123)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
