/**
 * Enrollment Feature — Shared utility helpers.
 * Single source of truth for schedule formatting, rupiah formatting, and
 * WhatsApp message generation.
 */

import type { PublicKelas } from "./types"

// ─── Schedule ─────────────────────────────────────────────────────────────

/** Ordered index for each day (Minggu = 0, Senin = 1, … Sabtu = 6) */
const DAY_ORDER: Record<string, number> = {
  Minggu: 0, Senin: 1, Selasa: 2, Rabu: 3,
  Kamis: 4, Jumat: 5, Sabtu: 6,
}
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]

/**
 * Formats a schedule array into a human-readable Indonesian string.
 *
 * Rules:
 * - All 7 days                           → "Setiap Hari"
 * - 2 days                               → "Senin dan Rabu"
 * - Sequential run (consecutive indices) → "Senin sampai Kamis"
 * - Multiple groups with a sequential    → "Senin sampai Kamis, dan Sabtu"
 * - Non-sequential                       → "Senin, Rabu, dan Jumat"
 */
export function formatJadwal(jadwal: string[] | undefined | null): string {
  if (!jadwal || jadwal.length === 0) return "Jadwal belum ditentukan"
  if (jadwal.length === 7 || (jadwal.length >= 7 && new Set(jadwal).size === 7)) {
    return "Setiap Hari"
  }

  // Sort by day order; fall back to original index for unknown keys
  const sorted = [...jadwal].sort((a, b) => {
    const ai = DAY_ORDER[a] ?? 99
    const bi = DAY_ORDER[b] ?? 99
    return ai - bi
  })

  if (sorted.length === 1) return sorted[0]

  /** Split the sorted days into consecutive "runs" */
  const runs: string[][] = []
  let run: string[] = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const prev = DAY_ORDER[sorted[i - 1]] ?? -1
    const curr = DAY_ORDER[sorted[i]] ?? -1
    if (curr === prev + 1) {
      run.push(sorted[i])
    } else {
      runs.push(run)
      run = [sorted[i]]
    }
  }
  runs.push(run)

  /** Stringify a single run */
  const stringifyRun = (r: string[]): string => {
    if (r.length === 1) return r[0]
    if (r.length === 2) return `${r[0]} dan ${r[1]}`
    return `${r[0]} sampai ${r[r.length - 1]}`
  }

  if (runs.length === 1) return stringifyRun(runs[0])

  // Multiple groups: join with ", " and last group with ", dan "
  const parts = runs.map(stringifyRun)
  return parts.slice(0, -1).join(", ") + ", dan " + parts[parts.length - 1]
}

// Re-export day names for other uses if needed
export { DAY_NAMES }

// ─── Currency ─────────────────────────────────────────────────────────────

export function formatRupiahLocal(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// ─── File URL resolution ───────────────────────────────────────────────────

/** Resolves a stored path / URL to a fully-qualified URL for <img> src. */
export function resolveFileUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return `/api/files/${path}`
}

// ─── Dynamic form field extraction (heuristic) ────────────────────────────

export function extractFromFormData(
  formData: Record<string, unknown>,
  keys: string[]
): string {
  const entry = Object.entries(formData).find(([k]) =>
    keys.some((key) => k.toLowerCase().includes(key.toLowerCase()))
  )
  return entry ? String(entry[1] ?? "") : ""
}

// ─── WhatsApp message builders ────────────────────────────────────────────

export function buildWhatsAppPaymentLink(params: {
  adminPhone: string
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
}): string {
  const { adminPhone, kelas, formData, pendaftarId } = params
  const name = extractFromFormData(formData, ["nama lengkap", "nama"])
  const school = extractFromFormData(formData, ["sekolah", "asal sekolah", "instansi", "pendidikan"])
  const address = extractFromFormData(formData, ["alamat", "tempat tinggal", "domisili"])

  const text = `Assalamu'alaikum Admin Rumah Tahsin Al Fatih,

Saya telah mengisi data pendaftaran online untuk kelas *${kelas?.nama ?? ""}*:
- *ID Pendaftaran*: ${pendaftarId ?? "-"}
- *Nama*: ${name || "-"}
- *Asal Sekolah*: ${school || "-"}
- *Alamat*: ${address || "-"}

Saya ingin mengonfirmasi bahwa saya akan menyelesaikan pembayaran pendaftaran pada hari:

*[Masukkan Hari/Tanggal Pembayaran]*

Mohon berkas pendaftaran saya tidak dihapus otomatis terlebih dahulu. Terima kasih.`

  return `https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`
}

export function buildWhatsAppConfirmLink(params: {
  adminPhone: string
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
}): string {
  const { adminPhone, kelas, formData, pendaftarId } = params
  const name = extractFromFormData(formData, ["nama lengkap", "nama"])
  const school = extractFromFormData(formData, ["sekolah", "asal sekolah", "instansi", "pendidikan"])
  const address = extractFromFormData(formData, ["alamat", "tempat tinggal", "domisili"])

  const text = `Assalamu'alaikum Admin Rumah Tahsin Al Fatih,

Saya telah mengisi pendaftaran online dan mengunggah bukti transfer untuk kelas *${kelas?.nama ?? ""}*:
- *ID Pendaftaran*: ${pendaftarId ?? "-"}
- *Nama*: ${name || "-"}
- *Asal Sekolah*: ${school || "-"}
- *Alamat*: ${address || "-"}

Mohon untuk mengecek bukti transfer yang telah saya kirimkan. Terima kasih.`

  return `https://wa.me/${adminPhone}?text=${encodeURIComponent(text)}`
}
