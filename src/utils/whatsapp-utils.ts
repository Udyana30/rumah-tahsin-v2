/**
 * SSOT utilitas normalisasi, validasi, dan fallback nomor WhatsApp.
 * Menangani format lokal Indonesia (08xx, +62 8xx, 6208xx, 8xx) maupun internasional (E.164).
 */
export function normalizePhoneToWA(phone?: string | null): string {
  if (!phone || typeof phone !== "string") return ""
  const digits = phone.replace(/[^0-9]/g, "")
  if (!digits) return ""

  // Tangani salah ketik umum "6208..." -> "628..."
  if (digits.startsWith("620")) {
    return "62" + digits.slice(3)
  }

  // Konversi awalan lokal "0..." -> "62..."
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1)
  }

  // Konversi input tanpa awalan negara/0 (langsung "812...") -> "62812..."
  if (digits.startsWith("8") && digits.length >= 9 && digits.length <= 13) {
    return "62" + digits
  }

  return digits
}

/**
 * Memastikan digit nomor WhatsApp memenuhi panjang standar E.164 (9–15 digit, tidak diawali 0).
 */
export function isValidWhatsAppPhone(phone?: string | null): boolean {
  const normalized = normalizePhoneToWA(phone)
  return /^[1-9]\d{8,14}$/.test(normalized)
}

/**
 * Menormalkan input opsional nomor WA admin kelas untuk disimpan ke database.
 * - Kosong / spasi saja -> `null` (agar kelas otomatis fallback ke nomor pusat).
 * - Terisi tapi tidak valid -> melempar Error dengan pesan informatif.
 */
export function sanitizeOptionalWhatsAppPhone(raw?: string | null): string | null {
  if (raw === undefined || raw === null) return null
  const trimmed = String(raw).trim()
  if (!trimmed) return null

  const normalized = normalizePhoneToWA(trimmed)
  if (!/^[1-9]\d{8,14}$/.test(normalized)) {
    throw new Error(
      "Format Nomor WhatsApp Admin Kelas tidak valid. Gunakan minimal 9–15 digit angka (contoh: 6281234567890 atau 081234567890)."
    )
  }
  return normalized
}

/**
 * Memilih nomor WhatsApp target berdasarkan urutan prioritas (mis. nomorAdmin kelas -> adminPhone pusat).
 * Hanya mengambil kandidat pertama yang valid setelah dinormalisasi; mencegah broken link `wa.me/`.
 */
export function resolveWhatsAppTargetPhone(
  ...candidates: Array<string | null | undefined>
): string {
  for (const candidate of candidates) {
    const normalized = normalizePhoneToWA(candidate)
    if (/^[1-9]\d{8,14}$/.test(normalized)) {
      return normalized
    }
  }
  for (const candidate of candidates) {
    const normalized = normalizePhoneToWA(candidate)
    if (normalized) return normalized
  }
  return ""
}

export function openWhatsAppChat(phone: string, message: string) {
  const normalized = normalizePhoneToWA(phone)
  window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(message)}`, "_blank")
}
