export interface Breakdown {
  tahsin: number
  lanjutan: number
  tahfidz: number
}

export interface RekapKeuangan {
  bulan: string
  nominal: number
}

export interface StatusSPP {
  name: string
  value: number
  color: string
}

export interface TunggakanSiswa {
  nis: string
  nama: string
  kelas: string
  kelompok?: string
  tunggakan_count: number
  nominal: number
  whatsapp: string
  bulan_detail: string[]
}

export interface CategoryStatus {
  label: string
  percentage: number
  is100: boolean
}

export interface PendaftarBelumKelompokClass {
  kelasId: string
  kelasNama: string
  count: number
}

export interface RekapPendaftaranPeriode {
  periodeId: string
  periodeNama: string
  tanggalMulaiFormatted: string
  totalPendaftar: number
  trendPercent: number // percentage change compared to previous period (+/-)
}

export interface RekapKelulusanPeriode {
  bulanIndex: number
  bulan: string
  bulanNama: string
  tahun: number
  lulus: number
  keluar: number
}

export interface PendaftarTerbaru {
  id: string
  nama: string
  status: string
  tanggalDaftar: string
  kelasNama: string
  submittedAt: string
  utmSource?: string | null
}

export interface MarketingAttributionItem {
  name: string
  count: number
  percentage: number
  color: string
}

export interface DashboardStats {
  totalSiswa: number
  siswaBaru: number
  breakdown: Breakdown
  pemasukanSPP: number
  targetSPP: number
  persentaseSPP: number
  sudahBayar: number
  belumBayar: number
  categoryStatus?: CategoryStatus[]
  pendaftarBaru: number
  pendaftarBelumKelompokTotal?: number
  pendaftarBelumKelompokClasses?: PendaftarBelumKelompokClass[]
  rekapPendaftaranPeriode?: RekapPendaftaranPeriode[]
  rekapKelulusanPeriode?: RekapKelulusanPeriode[]
  pendaftarTerbaruList?: PendaftarTerbaru[]
  marketingAttribution?: MarketingAttributionItem[]
  verifikasiSPP: number
  rekapKeuangan: RekapKeuangan[]
  statusSPP: StatusSPP[]
  tunggakan: TunggakanSiswa[]
}

export interface WhatsAppTemplateConfig {
  templates?: {
    reminder_simple?: string
    [key: string]: string | undefined
  }
}
