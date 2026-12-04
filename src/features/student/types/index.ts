export interface Student {
  nis: string
  nama: string
  status: "Aktif" | "Cuti" | "Lulus" | "Keluar"
  tanggalDaftar: string
  whatsapp: string
  jenisKelamin: "Laki-laki" | "Perempuan"
  ttl: string
  alamat: string
  namaAyah: string
  hpAyah: string
  namaIbu: string
  hpIbu: string
  formData: Record<string, any>
  periodeId: string | null
  periode_nama: string | null
  kelas: string
  kelas_ids: string[]
  kelompok_ids: string[]
  kelompok_nama: string | null
  createdAt?: string
  updatedAt?: string
}

export interface Kelas {
  id: string
  nama: string
  aktif: boolean
  biaya: number
  kapasitas: number
  prerequisiteClasses?: { id: string; nama: string; slug?: string }[]
  prerequisiteIds?: string[]
  isTingkatLanjut?: boolean
}

export interface Kelompok {
  id: string
  nama: string
  kelasId: string
  kapasitas: number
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

export interface StudentListFilters {
  page?: number
  limit?: number
  q?: string
  periode?: string
  kelasId?: string
  kelompokId?: string
  status?: string
  sortBy?: string
}

export interface PaginatedStudentsResponse {
  data: Student[]
  total: number
  page: number
  limit: number
  totalPages: number
  uniquePeriods: string[]
}
