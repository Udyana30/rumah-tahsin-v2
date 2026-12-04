export interface FormFieldSchema {
  id: string
  type: "text" | "textarea" | "number" | "dropdown" | "radio" | "checkbox" | "file"
  label: string
  placeholder?: string
  required: boolean
  options?: string[]
}

export interface Kelompok {
  id: string
  kelasId: string
  nama: string
  deskripsi?: string | null
  jadwal?: any
  kapasitas: number
  createdAt: string
  updatedAt: string
}

export interface Periode {
  id: string
  nama: string
  aktif: boolean
}

export interface Kelas {
  id: string
  nama: string
  slug: string
  deskripsi?: string | null
  biaya: number
  biayaBerlakuMulai?: Date | string | null
  kapasitas: number
  jadwal: string[] | any
  bannerUrl?: string | null
  instruksi?: string | null
  rekeningInfo?: string | null
  nomorAdmin?: string | null
  formSchema: FormFieldSchema[] | any
  gambarUrls?: string[] | any
  aktif: boolean
  periodeId?: string | null
  createdAt: string
  updatedAt: string
  
  // Custom joined count fields from class list
  siswa_count?: number
  pendaftar_count?: number
  kelompok_count?: number
  total_kelompok_kapasitas?: number
  
  // Custom joined list fields from class detail
  kelompok?: Kelompok[]

  // Prerequisite fields for advanced classes (Kelas Inherit / Tingkat Lanjut)
  prerequisiteIds?: string[]
  prerequisiteClasses?: { id: string; nama: string; slug: string }[]
  isTingkatLanjut?: boolean
}
