import { prisma } from "@/lib/prisma"

export interface WhatsAppSettingsInput {
  adminPhone: string
  templates: {
    siswa_kontak?: string
    rejection?: string
    invoice?: string
    confirm?: string
    spp_rejection?: string
    reminder_simple?: string
    reminder_table?: string
  }
}

export class WhatsappSettingsService {
  private static WHATSAPP_CONFIG_ID = "whatsapp_config"

  static DEFAULT_WHATSAPP_CONFIG = {
    id: "whatsapp_config",
    admin_phone: "6285857831087",
    templates: {
      siswa_kontak: "Assalamu'alaikum {nama},",
      invoice:
        "Assalamu'alaikum {nama},\n\nTerima kasih telah melakukan pendaftaran di kelas {kelas} di Rumah Tahsin Al Fatih.\n\nBerikut detail pendaftaran Anda:\n- ID Pendaftaran: {id_pendaftaran}\n- Nama Calon Siswa: {nama}\n- Kelas Tujuan: {kelas}\n- Total Pembayaran: {nominal}\n\nSilakan selesaikan pembayaran dan unggah bukti transfer melalui tautan pendaftaran berikut:\n{daftar_url}\n\nTerima kasih.",
      rejection:
        "Assalamu'alaikum {nama},\n\nMohon maaf, bukti pembayaran pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} di Rumah Tahsin Al Fatih ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan unggah kembali bukti transfer yang benar melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.",
      confirm:
        "Assalamu'alaikum {nama}, kami dari panitia pendaftaran Rumah Tahsin Al Fatih ingin mengonfirmasi pendaftaran Anda.",
      spp_rejection:
        "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nMohon maaf, pembayaran SPP untuk bulan *{bulan}* sejumlah *{nominal}* ditolak oleh admin dengan alasan:\n\n\"{alasan}\"\n\nSilakan lakukan pembayaran ulang dan unggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      reminder_simple:
        "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan pengingat tagihan SPP yang belum diselesaikan:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Bulan Tunggakan SPP:*\n{bulan}\n\n*Total Tagihan: {nominal}* ({tunggakan_count} bulan)\n\nMohon untuk melakukan pembayaran dan mengunggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
      reminder_table:
        "Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}* (NIS: {nis})\n\nKami dari bendahara *Rumah Tahsin Al Fatih* menginfokan tagihan SPP yang belum diselesaikan untuk tahun {tahun}:\n\n- Siswa : *{nama}*\n- Kelas : {kelas}\n- Kelompok : {kelompok}\n\n*Rincian Tagihan SPP:*\n{tabel_tagihan}\n\nPembayaran via transfer ke:\nBank BSN *7088 2024 0001*\na.n. *Rumah Tahsin Al Fatih*\n\nSetelah transfer, mohon unggah bukti pembayaran melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.",
    },
  }

  static async getWhatsAppSettings() {
    const doc = await prisma.settingsWhatsApp.findUnique({
      where: { id: this.WHATSAPP_CONFIG_ID },
    })

    if (!doc) {
      return this.DEFAULT_WHATSAPP_CONFIG
    }

    return {
      id: this.WHATSAPP_CONFIG_ID,
      admin_phone: doc.adminPhone,
      templates: {
        siswa_kontak: doc.templateSiswaKontak,
        rejection: doc.templateRejection,
        invoice: doc.templateInvoice,
        confirm: doc.templateConfirm,
        spp_rejection: doc.templateSppRejection || this.DEFAULT_WHATSAPP_CONFIG.templates.spp_rejection,
        reminder_simple: doc.templateReminderSimple,
        reminder_table: doc.templateReminderTable,
      },
    }
  }

  static async getPublicWhatsAppSettings() {
    const doc = await prisma.settingsWhatsApp.findUnique({
      where: { id: this.WHATSAPP_CONFIG_ID },
      select: { adminPhone: true },
    })

    return {
      admin_phone: doc?.adminPhone || this.DEFAULT_WHATSAPP_CONFIG.admin_phone,
    }
  }

  static async saveWhatsAppSettings(data: WhatsAppSettingsInput) {
    // Validate phone format: numbers only
    let phone = data.adminPhone.replace(/\D/g, "")
    if (!phone) {
      throw new Error("Nomor WhatsApp admin tidak valid")
    }

    // Standardize lead-zero to country code (62)
    if (phone.startsWith("0")) {
      phone = "62" + phone.substring(1)
    }

    const t = {
      ...this.DEFAULT_WHATSAPP_CONFIG.templates,
      ...data.templates,
    }

    const upserted = await prisma.settingsWhatsApp.upsert({
      where: { id: this.WHATSAPP_CONFIG_ID },
      create: {
        id: this.WHATSAPP_CONFIG_ID,
        adminPhone: phone,
        templateSiswaKontak: t.siswa_kontak,
        templateRejection: t.rejection,
        templateInvoice: t.invoice,
        templateConfirm: t.confirm,
        templateSppRejection: t.spp_rejection,
        templateReminderSimple: t.reminder_simple,
        templateReminderTable: t.reminder_table,
      },
      update: {
        adminPhone: phone,
        templateSiswaKontak: t.siswa_kontak,
        templateRejection: t.rejection,
        templateInvoice: t.invoice,
        templateConfirm: t.confirm,
        templateSppRejection: t.spp_rejection,
        templateReminderSimple: t.reminder_simple,
        templateReminderTable: t.reminder_table,
      },
    })

    return {
      admin_phone: upserted.adminPhone,
      templates: {
        siswa_kontak: upserted.templateSiswaKontak,
        rejection: upserted.templateRejection,
        invoice: upserted.templateInvoice,
        confirm: upserted.templateConfirm,
        spp_rejection: upserted.templateSppRejection || this.DEFAULT_WHATSAPP_CONFIG.templates.spp_rejection,
        reminder_simple: upserted.templateReminderSimple,
        reminder_table: upserted.templateReminderTable,
      },
    }
  }
}
