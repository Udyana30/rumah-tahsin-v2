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
  bulanMulaiSpp?: string | null
  aktif: boolean
}

export interface PlacementSpreadsheetRowInput {
  rowNumber: number
  no: string
  nis: string
  rawNis: string
  nama: string
  rawNama: string
  kelompok: string
  rawKelompok: string
  angkatan: string
  rawAngkatan: string
  noPendaftaran?: string
  whatsapp?: string
  selectedPendaftarId?: string
}

export interface PlacementAmbiguousCandidate {
  pendaftarId: string
  nomorPendaftaran: string
  nama: string
  whatsapp: string
  thirdInfo: { type: "alamat" | "email"; value: string } | null
  approvedAt?: string | null
}

export type PlacementPreviewRowStatus = "valid" | "ambiguous" | "error"

export interface PlacementPreviewRowResult extends PlacementSpreadsheetRowInput {
  status: PlacementPreviewRowStatus
  messages: string[]
  cleanedFields: string[]
  matchedPendaftarId?: string
  matchedNomorPendaftaran?: string
  matchedNama?: string
  matchedWhatsapp?: string
  ambiguousCandidates?: PlacementAmbiguousCandidate[]
}

export interface PlacementPreviewGroupSummary {
  nama: string
  action: "create" | "append" | "conflict"
  existingGroupId?: string
  existingMemberCount: number
  incomingCount: number
  targetCapacity: number
  prefixNis: string
  conflictReason?: string
}

export interface PlacementPreviewResponse {
  kelas: { id: string; nama: string; kapasitas: number; biaya: number }
  periode: { id: string; nama: string; angkatanNumber: string | null }
  sppStartMonthLabel: string
  summary: {
    totalRows: number
    validCount: number
    ambiguousCount: number
    errorCount: number
    canExecute: boolean
  }
  groups: PlacementPreviewGroupSummary[]
  rows: PlacementPreviewRowResult[]
}

export interface PlacementRollbackPayload {
  createdGroupIds: string[]
  nisList: string[]
  paymentIds: string[]
  pendaftarIds: string[]
}

export interface PlacementRollbackResponse {
  ok: boolean
  revertedStudentsCount: number
  deletedGroupsCount: number
  deletedPaymentsCount: number
}

export interface PlacementExecuteResponse {
  ok: boolean
  placedCount: number
  createdGroupsCount: number
  updatedGroupsCount: number
  sppStartMonthLabel: string
  rollbackPayload: PlacementRollbackPayload
  results: Array<{
    nis: string
    nama: string
    kelompok: string
    pendaftarId: string
  }>
}
