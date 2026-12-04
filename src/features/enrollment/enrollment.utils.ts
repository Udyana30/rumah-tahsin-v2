/**
 * Enrollment Feature — Shared utility helpers.
 * Single source of truth for schedule formatting, rupiah formatting, and
 * WhatsApp message generation.
 */

import type { PublicKelas } from "./types"
import { resolveImageUrl } from "@/lib/image-utils"
import { resolveWhatsAppTargetPhone } from "@/utils/whatsapp-utils"
import { extractRegistrantName } from "@/features/registration/utils/status-utils"

// ─── Schedule ─────────────────────────────────────────────────────────────

/** Ordered index for each day (Minggu = 0, Senin = 1, … Sabtu = 6) */
const DAY_ORDER: Record<string, number> = {
  Minggu: 0, Senin: 1, Selasa: 2, Rabu: 3,
  Kamis: 4, Jumat: 5, Sabtu: 6,
}
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]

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

/** Resolves a stored path / URL to a CDN-optimized URL for <img> src. */
export function resolveFileUrl(path: string | null | undefined, width?: number): string | null {
  if (!path) return null
  const resolved = resolveImageUrl(path, width ? { width } : undefined)
  return resolved || null
}

// ─── Dynamic form field extraction for WhatsApp ────────────────────────────

export function formatFormDataForWhatsApp(
  kelas: PublicKelas | null,
  formData: Record<string, unknown>
): string {
  const formatSingleValue = (val: unknown): string => {
    if (val === undefined || val === null || val === "") return "-"
    if (Array.isArray(val)) return val.join(", ")
    if (typeof val === "object") {
      const obj = val as Record<string, unknown>
      return String(obj.filename || obj.name || obj.label || JSON.stringify(val))
    }
    return String(val)
  }

  if (kelas?.formSchema && Array.isArray(kelas.formSchema) && kelas.formSchema.length > 0) {
    const lines = kelas.formSchema.map((field) => {
      const val = formData[field.id]
      return `- *${field.label}*: ${formatSingleValue(val)}`
    })
    return lines.join("\n")
  }

  // Fallback if schema is empty or missing: iterate entries
  const entries = Object.entries(formData)
  if (entries.length > 0) {
    return entries
      .map(([key, val]) => `- *${key}*: ${formatSingleValue(val)}`)
      .join("\n")
  }

  return "- *Data Diri*: -"
}

// ─── WhatsApp message builders ────────────────────────────────────────────

export function buildWhatsAppPaymentLink(params: {
  adminPhone: string
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
}): string {
  const { adminPhone, kelas, formData, pendaftarId } = params
  const formDetails = formatFormDataForWhatsApp(kelas, formData)

  const text = `Assalamu'alaikum Admin Rumah Tahsin Al Fatih,

Saya telah mengisi data pendaftaran online untuk kelas *${kelas?.nama ?? ""}*:
- *ID Pendaftaran*: ${pendaftarId ?? "-"}
${formDetails}

Saya ingin mengonfirmasi bahwa saya akan menyelesaikan pembayaran pendaftaran pada hari:

*[Masukkan Hari/Tanggal Pembayaran]*

Mohon berkas pendaftaran saya tidak dihapus terlebih dahulu. Terima kasih.`

  const cleanPhone = resolveWhatsAppTargetPhone(kelas?.nomorAdmin, adminPhone)
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
}

function resolveEnrollmentParticipantName(
  kelas: PublicKelas | null,
  formData: Record<string, unknown>
): string {
  // Prioritize dynamic schema field labeled "Nama..." (excluding parents)
  if (kelas?.formSchema && Array.isArray(kelas.formSchema)) {
    for (const field of kelas.formSchema) {
      const label = (field.label || "").toLowerCase()
      if (
        (label.includes("nama") || label === "name") &&
        !label.includes("ayah") &&
        !label.includes("ibu") &&
        !label.includes("ortu")
      ) {
        const val = formData?.[field.id]
        if (typeof val === "string" && val.trim()) {
          return val.trim()
        }
      }
    }
  }
  const fallback = extractRegistrantName({ formData })
  return fallback && fallback !== "—" ? fallback : "-"
}

export function buildWhatsAppConfirmLink(params: {
  adminPhone: string
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
  isAccepted?: boolean
}): string {
  const { adminPhone, kelas, formData, pendaftarId, isAccepted = false } = params
  const namaPeserta = resolveEnrollmentParticipantName(kelas, formData)
  const namaKelas = kelas?.nama || "-"
  const regId = pendaftarId || "-"

  const text = isAccepted
    ? `Assalamu'alaikum Admin Rumah Tahsin Al Fatih,

Saya ingin mengonfirmasi pendaftaran yang telah disetujui:
• *Nama Peserta*: ${namaPeserta}
• *Kelas*: ${namaKelas}
• *ID Pendaftaran*: ${regId}

Mohon informasi terkait jadwal dan penempatan kelompok belajar. Terima kasih.`
    : `Assalamu'alaikum Admin Rumah Tahsin Al Fatih,

Saya ingin mengonfirmasi pendaftaran dan pengecekan bukti pembayaran:
• *Nama Peserta*: ${namaPeserta}
• *Kelas*: ${namaKelas}
• *ID Pendaftaran*: ${regId}

Mohon berkenan untuk dicek dan diproses. Terima kasih.`

  const cleanPhone = resolveWhatsAppTargetPhone(kelas?.nomorAdmin, adminPhone)
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
}
