export interface PublicGroupOption {
  id: string
  nama: string
  jadwal?: string | null
  jumlahSiswa?: number
}

export interface PublicClassOption {
  id: string
  nama: string
  slug: string
  biaya: number
  kelompok: PublicGroupOption[]
}

export interface PublicStudentSearchResult {
  nis: string
  nama: string
  kelas: string
  kelompok: string
  biaya: number
  tanggalDaftar: string | null
  bulanMulaiSpp?: string | null
  whatsapp?: string | null
  status?: string | null
  periode?: string | null
  riwayatStudi?: any[]
  riwayatKelas?: any[]
}

export interface StudentPaymentDetailItem {
  id: string
  pembayaranId: string
  item: string
  bulan: string
  tahun: number
  nominal: number
}

export interface StudentPaymentRecord {
  id: string
  total: number
  keterangan: string | null
  catatan?: string | null
  tanggal: string
  buktiPath: string | null
  pengirim: string | null
  status: "Menunggu" | "Tervalidasi" | "Ditolak"
  bulan: string[]
  detailPembayaran?: StudentPaymentDetailItem[]
}

export interface StudentPaymentStatusResponse {
  nis: string
  nama: string
  kelas: string
  kelompok: string
  biaya: number
  tanggalDaftar: string | null
  bulanMulaiSpp?: string | null
  status?: string | null
  riwayatStudi?: any[]
  riwayatKelas?: any[]
  serverNow?: string
  serverYear?: number
  payments: StudentPaymentRecord[]
}

export interface PublicBankAccount {
  id: string
  bank: string
  noRekening: string
  atasNama: string
  type?: string | null
  imageUrl?: string | null
  color?: string | null
  isActive?: boolean
}

export interface SubmitSppPaymentPayload {
  nis: string
  bulan: string[] // e.g. ["Jan 2026", "Feb 2026"]
  total: number
  buktiPath: string
  pengirim: string
  catatan?: string
}

export interface SubmitSppPaymentResponse {
  id: string
  nis: string
  total: number
  status: string
  bulan: string[]
}
