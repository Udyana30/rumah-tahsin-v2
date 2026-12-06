// =============================================================================
// Payment Feature — Type Definitions
// Single Source of Truth for all data shapes used across the payment feature.
// =============================================================================

export interface DetailPembayaran {
  id: string
  pembayaranId: string
  item: string
  bulan: string
  tahun: number
  nominal: number
}

export interface Payment {
  id: string
  nis: string
  total: number
  keterangan: string | null
  tanggal: string
  buktiPath: string | null
  pengirim: string | null
  catatan: string | null
  status: "Menunggu" | "Tervalidasi" | "Ditolak"
  validatedBy: string | null
  validatedAt: string | null
  rejectedBy: string | null
  rejectedAt: string | null
  createdAt: string
  updatedAt: string
  detailPembayaran: DetailPembayaran[]
  siswa?: Siswa
}

export interface SiswaKelas {
  kelasId: string
  kelas: {
    id: string
    nama: string
    slug: string
  }
}

export interface SiswaKelompok {
  kelompokId: string
  kelompok: {
    id: string
    nama: string
  }
}

export interface Siswa {
  nis: string
  nama: string
  namaAyah: string | null
  whatsapp: string | null
  tanggalDaftar: string | null
  status: string
  siswaKelas: SiswaKelas[]
  siswaKelompok: SiswaKelompok[]
  periode_nama?: string | null
}


export interface PembayaranDetail {
  id: string
  nis: string
  total: number
  keterangan: string | null
  tanggal: string
  buktiPath: string | null
  pengirim: string | null
  catatan: string | null
  status: string
  validated_by: string | null
  validated_at: string | null
  rejected_by: string | null
  rejected_at: string | null
  created_at: string
  updated_at: string
  detailPembayaran: DetailPembayaran[]
  siswa?: Siswa | null
  kelas?: string | null
  kelompok?: string | null
}

export interface AuditLog {
  id: string
  action: string
  trx_id: string | null
  nis: string | null
  nama: string
  total: number
  by: string
  by_email: string
  catatan: string | null
  created_at: string
  corrected: boolean
  corrected_by: string | null
  correction_reason: string | null
  corrected_at: string | null
  pembayaran_detail: PembayaranDetail | null
  siswa?: Siswa | null
  kelas?: string | null
  kelompok?: string | null
}

export interface SppPerKelasRow {
  nis: string
  nama: string
  kelas: string
  biaya: number
  kelompok: string
  pembayaran: number[] // Array of 12, 0 = belum, 1 = lunas
  nominalPembayaran: number[]
  tanggalDaftar: string | null
  bulanMulaiSpp?: string | Date | null
  whatsapp: string | null
  status?: string
  riwayatKelas?: any[]
  riwayatStudi?: any[]
  riwayatPembayaran?: Array<{ bulan: string; tahun: number }>
}

export interface Kelas {
  id: string
  nama: string
  aktif: boolean
  biaya?: number
}

export interface Kelompok {
  id: string
  nama: string
  kelasId: string
}

export interface Periode {
  id: string
  nama: string
  aktif: boolean
}

export interface PaymentListFilters {
  page?: number
  limit?: number
  status?: string
  nis?: string
  q?: string
  kelasId?: string
  kelompokId?: string
  sortOrder?: "asc" | "desc"
}

export interface PaginatedPaymentsResponse {
  payments: Payment[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface AuditLogFilters {
  page?: number
  limit?: number
  q?: string
  action?: string
  kelasId?: string
  kelompokId?: string
  validator?: string
  sortOrder?: "asc" | "desc"
}

export interface PaginatedAuditLogsResponse {
  logs: AuditLog[]
  total: number
  page: number
  limit: number
  totalPages: number
}

