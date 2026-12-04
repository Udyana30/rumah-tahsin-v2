/**
 * Enrollment Feature — Public student registration types.
 * These mirror the API response shapes from:
 *   GET /api/registrations/public/daftar/[slug]
 *   GET /api/registrations/public/pendaftar/[id]
 */

import type { FormFieldSchema } from "@/features/class/types"

// ─── Public Kelas (from /api/registrations/public/daftar/[slug]) ────────────

export interface PublicRekening {
  id?: string
  bank: string
  noRekening: string
  atasNama: string
  type?: string
  imageUrl?: string | null
  color?: string
}

export interface PublicKelas {
  id: string
  nama: string
  slug: string
  deskripsi: string
  biaya: number
  jadwal: string[]
  bannerUrl: string
  instruksi: string
  nomorAdmin?: string | null
  formSchema: FormFieldSchema[]
  gambarUrls: string[]
  rekening: PublicRekening[]
  periode_nama?: string | null
}

// ─── Public Kelas Catalog (from /api/public/kelas) ──────────────────────────

export interface PublicKelasCard {
  id: string
  nama: string
  slug: string
  deskripsi: string
  biaya: number
  jadwal: string[]
  gambarUrls: string[]
  bannerUrl: string
  kapasitas: number
  siswa_count?: number
}

// ─── Registrant (from /api/registrations/public/pendaftar/[id]) ─────────────

export type PendaftarStatus =
  | "Menunggu_Pembayaran"
  | "Follow_Up"
  | "Menunggu_Verifikasi"
  | "Disetujui"
  | "Ditolak"
  | "Revisi_Diperlukan"
  | "Siswa_Aktif"

export interface PublicPendaftar {
  id: string
  nomor_pendaftaran?: string | null
  kelas_id: string
  kelas_nama: string
  kelas_slug: string
  biaya: number
  formData: Record<string, unknown>
  buktiPath: string | null
  status: PendaftarStatus
  alasan_tolak: string | null
  revisi_catatan: string | null
}

// ─── Multi-step wizard state ─────────────────────────────────────────────────

export type EnrollmentStep = 1 | 2 | 3

export interface EnrollmentState {
  step: EnrollmentStep
  formData: Record<string, unknown>
  pendaftarId: string | null
  buktiPath: string | null
  pendaftarStatus: PendaftarStatus | ""
  alasanTolak: string | null
}
