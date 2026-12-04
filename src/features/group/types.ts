export interface ScheduleSlot {
  hari: string
  jam_mulai: string
  jam_selesai: string
}

export interface Siswa {
  nis: string
  nama: string
  status: "Aktif" | "Cuti" | "Lulus" | "Keluar"
  tanggalDaftar: string
  whatsapp: string
  jenisKelamin: "Laki_laki" | "Perempuan" | string
  ttl: string
  alamat: string
  namaAyah?: string | null
  hpAyah?: string | null
  namaIbu?: string | null
  hpIbu?: string | null
  formData?: any
  periodeId?: string | null
  createdAt: string
  updatedAt: string
}

export interface Kelompok {
  id: string
  kelasId: string
  kelas_nama?: string
  periodeId?: string | null
  periode_nama?: string | null
  nama: string
  deskripsi?: string | null
  jadwal: ScheduleSlot[] | any
  kapasitas: number
  prefixNis?: string | null
  lastSeq: number
  createdAt: string
  updatedAt: string
  siswa_count?: number
  lulus_count?: number
  siswa?: Siswa[]
}

export interface Kelas {
  id: string
  nama: string
  slug: string
  biaya: number
  kapasitas: number
  jadwal: string[] | any
  aktif: boolean
  periodeId?: string | null
}

export interface PeriodePendaftaran {
  id: string
  nama: string
  aktif: boolean
}
