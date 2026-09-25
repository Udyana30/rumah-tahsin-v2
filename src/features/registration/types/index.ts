export interface Registrant {
  id: string
  nomor_pendaftaran?: string | null
  kelas_id: string
  kelas_nama: string
  kelas_slug: string
  biaya: number
  formData: Record<string, any>
  buktiPath: string | null
  status: "Menunggu_Pembayaran" | "Follow_Up" | "Menunggu_Verifikasi" | "Disetujui" | "Ditolak" | "Revisi_Diperlukan" | "Siswa_Aktif"
  delete_mode: "otomatis" | "manual"
  auto_delete_at: string | null
  periode_id: string | null
  periode_nama: string | null
  akun_generated: boolean
  siswa_nis: string | null
  created_at: string
  submitted_at: string | null
  approved_at: string | null
  approved_by: string | null
  rejected_at: string | null
  rejected_by: string | null
  alasan_tolak: string | null
  revisi_catatan: string | null
  revisi_at: string | null
  akun_at: string | null
}

export interface PeriodePendaftaran {
  id: string
  nama: string
  aktif: boolean
}

export interface Kelas {
  id: string
  nama: string
  aktif: boolean
  biaya: number
  kapasitas: number
  formSchema?: any[]
}

export interface Kelompok {
  id: string
  nama: string
  kelasId: string
  kapasitas: number
  siswa_count?: number
}

export interface WhatsAppSettings {
  admin_phone: string
  templates: {
    siswa_kontak?: string
    rejection?: string
    invoice?: string
    confirm?: string
    reminder_simple?: string
    reminder_table?: string
  }
}
