export interface Periode {
  id: string
  nama: string
  tanggalMulai?: string | Date | null
  tanggalSelesai?: string | Date | null
  tanggalTemuPerdana?: string | Date | null
  tanggalKelasPerdana?: string | Date | null
  bulanMulaiSpp?: string | Date | null
  aktif: boolean
  createdAt?: string | Date
  updatedAt?: string | Date
}

export interface PeriodeFormData {
  nama: string
  tanggalMulai: string
  tanggalSelesai: string
  tanggalTemuPerdana: string
  tanggalKelasPerdana: string
  bulanMulaiSpp: string
  aktif: boolean
}
